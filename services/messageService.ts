import { supabase } from "../lib/supabase";
import { readUploadBody } from "../lib/uploadBody";
import { getSessionUser } from "../lib/authFast";

export type ChatMessage = {
  id: string;
  chat_id: string;
  sender_id: string;
  text: string;
  created_at: string;
  updated_at: string;
  is_deleted: boolean;
  edited_at?: string | null; // «изменено» (Веха 87)
  // Вложение (пусто у обычных текстовых сообщений).
  attachment_path: string | null;
  attachment_type: "image" | "file" | null;
  attachment_name: string | null;
  attachment_size: number | null;
  // Подписанная ссылка для показа/скачивания. Живёт 1 час, выдаётся
  // при каждой загрузке ленты — НЕ хранится в базе.
  attachmentUrl?: string | null;
  // Ответ (Веха 80): на какое сообщение отвечает это, и его краткое
  // содержание для цитаты (в базе не хранится, подставляем при загрузке).
  reply_to?: string | null;
  replyPreview?: ReplyPreview | null;
};

export type ReplyPreview = Pick<
  ChatMessage,
  | "id"
  | "sender_id"
  | "text"
  | "created_at"
  | "is_deleted"
  | "attachment_type"
  | "attachment_name"
>;

// Что экран передаёт службе при отправке вложения.
export type OutgoingAttachment = {
  kind: "image" | "file";
  uri: string; // локальный адрес выбранного файла
  name: string; // человеческое имя (показываем в пузырьке)
  size?: number | null;
  mimeType?: string | null;
  // На вебе выбор документа отдаёт готовый объект File — надёжнее,
  // чем читать по uri.
  webFile?: Blob | null;
};

const BUCKET = "chat-attachments";
const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024; // потолок полки — 15 МБ

// Лента грузит переписку страницами по 100: сперва хвост, затем — по
// прокрутке вверх (как в Телеграме) — экран сам просит более ранние.
export const MESSAGES_PAGE = 100;

async function getCurrentUserId(): Promise<string> {
  const {
    data: { user },
    error,
  } = await getSessionUser();

  if (error || !user?.id) {
    throw new Error("Пользователь не авторизован");
  }

  return user.id;
}

const MESSAGE_FIELDS = `
  id,
  chat_id,
  sender_id,
  text,
  created_at,
  updated_at,
  is_deleted,
  edited_at,
  attachment_path,
  attachment_type,
  attachment_name,
  attachment_size,
  reply_to
`;

// Подписанные ссылки на вложения — одним запросом на пачку сообщений.
// Полка закрытая: голый путь не открывается, ссылка живёт 1 час.
// Ошибка подписи не роняет переписку: вложение покажется заглушкой.
//
// 23.12.2026: картинки в чате МИГАЛИ — переписка перечитывается при
// каждом новом сообщении, и каждый раз выдавалась НОВАЯ ссылка (другой
// адрес = картинка грузится заново). Теперь ссылка на файл запоминается
// и переиспользуется, пока ей жить больше 10 минут.
const SIGNED_TTL_SEC = 3600;
const SIGNED_REUSE_MS = (SIGNED_TTL_SEC - 600) * 1000;
const signedUrlCache = new Map<string, { url: string; at: number }>();

async function attachSignedUrls(messages: ChatMessage[]): Promise<void> {
  const now = Date.now();
  const paths = messages
    .filter((m) => m.attachment_path && !m.is_deleted)
    .map((m) => m.attachment_path as string);

  if (paths.length === 0) return;

  const missing = Array.from(new Set(paths)).filter((path) => {
    const cached = signedUrlCache.get(path);
    return !cached || now - cached.at > SIGNED_REUSE_MS;
  });

  if (missing.length > 0) {
    try {
      const { data: signed } = await supabase.storage
        .from(BUCKET)
        .createSignedUrls(missing, SIGNED_TTL_SEC);

      for (const item of signed || []) {
        if (item.path && item.signedUrl) {
          signedUrlCache.set(item.path, { url: item.signedUrl, at: now });
        }
      }
    } catch {
      // без новых ссылок — покажем, что помним, остальное заглушкой
    }
  }

  for (const m of messages) {
    if (m.attachment_path) {
      m.attachmentUrl = signedUrlCache.get(m.attachment_path)?.url || null;
    }
  }
}

function toPreview(m: ReplyPreview): ReplyPreview {
  return {
    id: m.id,
    sender_id: m.sender_id,
    text: (m.text || "").slice(0, 200),
    created_at: m.created_at,
    is_deleted: m.is_deleted,
    attachment_type: m.attachment_type,
    attachment_name: m.attachment_name,
  };
}

// Цитаты ответов: исходные сообщения берём из этой же пачки, а каких в
// ней нет (отвечали на старое) — одним запросом. Не вышло — переписка
// всё равно покажется, цитата будет «Сообщение недоступно».
async function attachReplies(messages: ChatMessage[]): Promise<void> {
  const replies = messages.filter((m) => m.reply_to);
  if (replies.length === 0) return;

  const known = new Map<string, ReplyPreview>(messages.map((m) => [m.id, m]));
  const missing = Array.from(
    new Set(replies.map((m) => m.reply_to as string)),
  ).filter((id) => !known.has(id));

  if (missing.length > 0) {
    try {
      const { data } = await supabase
        .from("messages")
        .select(
          "id, sender_id, text, created_at, is_deleted, attachment_type, attachment_name",
        )
        .in("id", missing);
      for (const row of (data || []) as ReplyPreview[]) known.set(row.id, row);
    } catch {
      // без цитат старых сообщений
    }
  }

  for (const m of replies) {
    const source = known.get(m.reply_to as string);
    m.replyPreview = source ? toPreview(source) : null;
  }
}

// Ссылка на один файл — когда нажали на документ в переписке из памяти
// телефона, а свежая ещё не загрузилась. null — сети нет или файла нет.
export async function getAttachmentUrl(path: string): Promise<string | null> {
  const cached = signedUrlCache.get(path);
  if (cached && Date.now() - cached.at <= SIGNED_REUSE_MS) return cached.url;
  try {
    const { data } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, SIGNED_TTL_SEC);
    if (!data?.signedUrl) return null;
    signedUrlCache.set(path, { url: data.signedUrl, at: Date.now() });
    return data.signedUrl;
  } catch {
    return null;
  }
}

export async function getMessages(
  chatId: string,
  // «Очистить чат»: сообщения не позднее этой отметки не показываем
  // (отметка лежит на строке участника, у собеседника своя).
  afterIso?: string | null,
): Promise<ChatMessage[]> {
  if (!chatId) {
    throw new Error("Не передан chatId");
  }

  let query = supabase
    .from("messages")
    .select(MESSAGE_FIELDS)
    .eq("chat_id", chatId);

  if (afterIso) {
    query = query.gt("created_at", afterIso);
  }

  // Берём ПОСЛЕДНИЕ MESSAGES_PAGE сообщений: сортируем от новых к
  // старым, режем, затем разворачиваем обратно в хронологию.
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(MESSAGES_PAGE);

  if (error) {
    throw new Error(error.message);
  }

  const messages = ((data || []) as ChatMessage[]).reverse();
  await Promise.all([attachSignedUrls(messages), attachReplies(messages)]);

  return messages;
}

// Страница более ранних сообщений — для подгрузки при прокрутке вверх.
// beforeIso — время самого старого уже показанного сообщения.
export async function getOlderMessages(
  chatId: string,
  beforeIso: string,
  afterIso?: string | null,
): Promise<ChatMessage[]> {
  if (!chatId || !beforeIso) {
    return [];
  }

  let query = supabase
    .from("messages")
    .select(MESSAGE_FIELDS)
    .eq("chat_id", chatId)
    .lt("created_at", beforeIso);

  if (afterIso) {
    query = query.gt("created_at", afterIso);
  }

  const { data, error } = await query
    .order("created_at", { ascending: false })
    .limit(MESSAGES_PAGE);

  if (error) {
    throw new Error(error.message);
  }

  const messages = ((data || []) as ChatMessage[]).reverse();
  await Promise.all([attachSignedUrls(messages), attachReplies(messages)]);

  return messages;
}

// Уведомление собеседникам о новом сообщении с Вехи 76 создаёт СЕРВЕР
// (триггер trg_notify_new_message на messages): раньше его слал телефон
// отправителя, и при обрыве связи получатель оставался без пуша.
// Вставлять уведомления вручную участникам теперь запрещено правилами.

export async function sendMessage(
  chatId: string,
  text: string,
  replyToId?: string | null,
): Promise<ChatMessage> {
  const senderId = await getCurrentUserId();

  if (!chatId) {
    throw new Error("Не передан chatId");
  }

  const trimmedText = text.trim();

  if (!trimmedText) {
    throw new Error("Сообщение пустое");
  }

  const { data, error } = await supabase
    .from("messages")
    .insert({
      chat_id: chatId,
      sender_id: senderId,
      text: trimmedText,
      ...(replyToId ? { reply_to: replyToId } : {}),
    })
    .select(MESSAGE_FIELDS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Не удалось отправить сообщение");
  }

  return data as ChatMessage;
}

// Отправка вложения: файл — на закрытую полку chat-attachments
// (путь начинается с id чата — на этом держатся правила доступа),
// затем обычное сообщение с полями вложения. В text кладём подпись
// («📷 Фото» / «📎 имя») — она же превью в списке чатов и в
// уведомлении; сам пузырёк текст-подпись не показывает.
export async function sendAttachmentMessage(
  chatId: string,
  attachment: OutgoingAttachment,
  replyToId?: string | null,
): Promise<ChatMessage> {
  const senderId = await getCurrentUserId();

  if (!chatId) {
    throw new Error("Не передан chatId");
  }

  if (attachment.size != null && attachment.size > MAX_ATTACHMENT_BYTES) {
    throw new Error("Файл больше 15 МБ — выберите файл поменьше");
  }

  // Содержимое файла: на вебе — File/Blob, в приложении — ArrayBuffer
  // (Blob в приложении ломал загрузку, см. lib/uploadBody.ts).
  const { body, size: bodySize } = await readUploadBody(
    attachment.uri,
    attachment.webFile,
  );

  if (bodySize > MAX_ATTACHMENT_BYTES) {
    throw new Error("Файл больше 15 МБ — выберите файл поменьше");
  }

  // Имя в хранилище — только латиница/цифры (кириллица в путях Storage
  // капризна); человеческое имя сохраняем отдельно в attachment_name.
  const extMatch = attachment.name.match(/\.[A-Za-z0-9]{1,8}$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : "";
  const storageName = `${Date.now()}-${Math.random()
    .toString(36)
    .slice(2, 8)}${ext}`;
  const path = `${chatId}/${storageName}`;

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, body, {
      contentType:
        attachment.mimeType ||
        (body instanceof Blob ? body.type : "") ||
        "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message || "Не удалось загрузить файл");
  }

  const text =
    attachment.kind === "image" ? "📷 Фото" : `📎 ${attachment.name}`;

  const { data, error } = await supabase
    .from("messages")
    .insert({
      chat_id: chatId,
      sender_id: senderId,
      text,
      attachment_path: path,
      attachment_type: attachment.kind,
      attachment_name: attachment.name,
      attachment_size: attachment.size ?? bodySize ?? null,
      ...(replyToId ? { reply_to: replyToId } : {}),
    })
    .select(MESSAGE_FIELDS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Не удалось отправить вложение");
  }

  return data as ChatMessage;
}

// Изменить СВОЁ текстовое сообщение (Веха 87): предлагаем первые 5
// минут, база принимает ещё 2 минуты сверху — дописать начатое.
export const EDIT_WINDOW_MS = 5 * 60 * 1000;

export async function editMyMessage(
  messageId: string,
  text: string,
): Promise<"ok" | "late" | "denied"> {
  const { data, error } = await supabase.rpc("edit_my_message", {
    p_message_id: messageId,
    p_text: text,
  });
  if (error) throw new Error(error.message);
  return data as "ok" | "late" | "denied";
}

// Удалить СВОЁ сообщение у обоих (Веха 81). Всё делает функция базы:
// проверяет автора, стирает текст, правит превью чата и убирает
// уведомление у собеседника. Файл вложения снимаем с полки следом; не
// вышло — его уберёт 90-дневный чистильщик.
export async function deleteMyMessage(message: ChatMessage): Promise<void> {
  const { data, error } = await supabase.rpc("delete_my_message", {
    p_message_id: message.id,
  });
  if (error || !data) {
    throw new Error(error?.message || "Не удалось удалить сообщение");
  }
  if (message.attachment_path) {
    try {
      await supabase.storage.from(BUCKET).remove([message.attachment_path]);
      signedUrlCache.delete(message.attachment_path);
    } catch {
      // уберёт чистильщик
    }
  }
}

export async function markChatAsRead(chatId: string): Promise<void> {
  const userId = await getCurrentUserId();

  if (!chatId) {
    throw new Error("Не передан chatId");
  }

  const { error } = await supabase
    .from("chat_participants")
    .update({
      last_read_at: new Date().toISOString(),
    })
    .eq("chat_id", chatId)
    .eq("user_id", userId);

  if (error) {
    throw new Error(error.message);
  }
}

// Своей realtime-подписки здесь больше НЕТ: с вехи чата экран диалога
// слушает таблицу messages через services/liveService (самолечение общее,
// капкан Вехи 29 закрыт в самой службе).
