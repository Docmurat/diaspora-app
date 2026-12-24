// Почтальон «Минги-Тау»: отправляет и проверяет коды подтверждения почты.
// Отправка — через ящик проекта на Яндексе (данные лежат в секретах).
// ВАЖНО (03.09.2026): библиотека denomailer в среде функций подвисала
// намертво (early termination без ошибок) — заменена прямым SMTP-диалогом
// с smtp.yandex.ru:465, с таймаутами и журналом каждого шага.
// @ts-nocheck — файл для Deno (сервер), обычная проверка VS Code к нему не применима

import { createClient } from "npm:@supabase/supabase-js@2";

// ВАЖНО: тема письма — только латиница.
// Кириллица в заголовке в прошлой версии превращалась в крякозябры.
// Русский текст живёт внутри письма (html/plain) — там всё в порядке.

const CODE_TTL_MINUTES = 10; // сколько живёт код
const RESEND_COOLDOWN_SECONDS = 60; // пауза между отправками
const MAX_ATTEMPTS = 5; // попыток ввода кода
const SMTP_TIMEOUT_MS = 25000; // предохранитель: дольше не ждём

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// purpose: "register" (регистрация, по умолчанию), "change_email"
// (смена почты в профиле — с 22.12.2026 тоже нашим кодом: встроенная
// почта службы auth на ВМ не настроена — ящик supabase-mail не существует)
// или "reset_password" («Забыли пароль?» на экране входа, 25.12.2026).
function purposeTexts(purpose: string) {
  if (purpose === "reset_password") {
    return {
      lead: "Код для восстановления пароля",
      ignore:
        "Если вы не просили сменить пароль в «Минги-Тау», просто удалите это письмо — пароль останется прежним.",
    };
  }
  if (purpose === "change_email") {
    return {
      lead: "Код подтверждения для смены почты",
      ignore: "Если вы не меняли почту в «Минги-Тау», просто удалите это письмо.",
    };
  }
  return {
    lead: "Код подтверждения для завершения регистрации",
    ignore: "Если вы не регистрировались в «Минги-Тау», просто удалите это письмо.",
  };
}

function buildHtml(code: string, purpose = "register") {
  const texts = purposeTexts(purpose);
  return `<!DOCTYPE html>
<html lang="ru">
<body style="margin:0;padding:0;background:#F4FAF4;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F4FAF4;padding:32px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:440px;background:#FFFFFF;border-radius:20px;padding:32px 28px;border:1px solid #DCEBE1;">
        <tr><td align="center" style="font-size:26px;font-weight:bold;color:#3F6B5B;padding-bottom:4px;">Минги-Тау</td></tr>
        <tr><td align="center" style="font-size:11px;letter-spacing:3px;color:#719686;padding-bottom:20px;">КАРАЧАЕВО-БАЛКАРСКОЕ СООБЩЕСТВО</td></tr>
        <tr><td align="center" style="font-size:15px;color:#4E7364;line-height:22px;padding-bottom:20px;">${texts.lead}</td></tr>
        <tr><td align="center" style="padding-bottom:20px;">
          <div style="display:inline-block;background:#EDF7F0;border:1px solid #9FC5AF;border-radius:16px;padding:16px 28px;font-size:32px;letter-spacing:8px;color:#3F6B5B;font-weight:bold;">${code}</div>
        </td></tr>
        <tr><td align="center" style="font-size:13px;color:#7E988B;line-height:20px;">Код действует ${CODE_TTL_MINUTES} минут.<br>${texts.ignore}</td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

// ---------- Прямой SMTP-разговор с Яндексом ----------

// Текст → base64 (для писем в UTF-8 и для логина/пароля)
function b64(text: string) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

// base64 длинными строками почта не любит — режем по 76 символов
function b64wrap(text: string) {
  return b64(text)
    .replace(/(.{76})/g, "$1\r\n")
    .trim();
}

// Письмо целиком: заголовки + текстовая и html-версии
function buildMime(
  from: string,
  to: string,
  subject: string,
  plain: string,
  html: string,
) {
  const boundary = "mingi-tau-" + Math.random().toString(36).slice(2);
  return [
    `From: Mingi-Tau <${from}>`,
    `To: <${to}>`,
    `Subject: ${subject}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="utf-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64wrap(plain),
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="utf-8"',
    "Content-Transfer-Encoding: base64",
    "",
    b64wrap(html),
    "",
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

// Отправка письма по SMTP своими руками, без библиотек.
// Каждый шаг пишется в журнал; на всё — жёсткий таймаут.
async function sendViaYandex(
  to: string,
  subject: string,
  plain: string,
  html: string,
) {
  const user = Deno.env.get("YANDEX_SMTP_USER")!;
  const pass = Deno.env.get("YANDEX_SMTP_PASS")!;

  const work = (async () => {
    console.log("почтальон: соединяюсь с smtp.yandex.ru:465");
    const conn = await Deno.connectTls({
      hostname: "smtp.yandex.ru",
      port: 465,
    });
    const reader = conn.readable.getReader();
    const writer = conn.writable.getWriter();
    const dec = new TextDecoder();
    const enc = new TextEncoder();
    let buf = "";

    // Читаем ответ сервера до финальной строки вида "250 ..." (код+пробел)
    async function expect(codes: string[], step: string) {
      while (true) {
        const lines = buf.split("\r\n");
        for (const line of lines) {
          if (/^\d{3} /.test(line)) {
            const code = line.slice(0, 3);
            if (!codes.includes(code)) {
              throw new Error(
                `почта: шаг «${step}» ответ ${line.slice(0, 120)}`,
              );
            }
            console.log(`почтальон: ${step} → ${code}`);
            buf = "";
            return;
          }
        }
        const { value, done } = await reader.read();
        if (done)
          throw new Error(`почта: соединение оборвалось на шаге «${step}»`);
        buf += dec.decode(value);
      }
    }

    async function say(cmd: string, masked?: string) {
      console.log("почтальон: →", masked ?? cmd);
      await writer.write(enc.encode(cmd + "\r\n"));
    }

    try {
      await expect(["220"], "приветствие");
      await say("EHLO mingi-tau.ru");
      await expect(["250"], "EHLO");
      await say("AUTH LOGIN");
      await expect(["334"], "AUTH");
      await say(b64(user), "(логин)");
      await expect(["334"], "логин");
      await say(b64(pass), "(пароль)");
      await expect(["235"], "пароль принят");
      await say(`MAIL FROM:<${user}>`);
      await expect(["250"], "MAIL FROM");
      await say(`RCPT TO:<${to}>`);
      await expect(["250", "251"], "RCPT TO");
      await say("DATA");
      await expect(["354"], "DATA");
      const mime = buildMime(user, to, subject, plain, html);
      await writer.write(enc.encode(mime + "\r\n.\r\n"));
      await expect(["250"], "письмо принято");
      await say("QUIT");
      // ответ на QUIT не ждём — письмо уже принято
    } finally {
      try {
        reader.releaseLock();
      } catch (_) {
        /* уже закрыт */
      }
      try {
        writer.releaseLock();
      } catch (_) {
        /* уже закрыт */
      }
      try {
        conn.close();
      } catch (_) {
        /* уже закрыт */
      }
    }
  })();

  // Предохранитель: если Яндекс молчит — падаем с понятной ошибкой,
  // а не висим до принудительного убийства функции.
  let timer: number | undefined;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("почта: не уложились в таймаут")),
      SMTP_TIMEOUT_MS,
    );
  });

  try {
    await Promise.race([work, timeout]);
    console.log("почтальон: письмо отправлено на", to.slice(0, 3) + "…");
  } finally {
    clearTimeout(timer);
  }
}

// ---------- Обработчик запросов ----------

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const {
      action,
      email,
      code,
      purpose: rawPurpose,
      newPassword,
    } = await req.json();
    const purpose =
      rawPurpose === "change_email" || rawPurpose === "reset_password"
        ? rawPurpose
        : "register";
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();

    if (
      !normalizedEmail ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
    ) {
      return json({ error: "Некорректная почта" }, 400);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    // Смена почты — только вошедшему: узнаём, кто просит, по его токену.
    let changingUserId: string | null = null;
    if (purpose === "change_email" || action === "change_email") {
      const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: authData } = await supabase.auth.getUser(token);
      changingUserId = authData?.user?.id ?? null;
      if (!changingUserId) {
        return json({ error: "Войдите в аккаунт ещё раз" }, 401);
      }
      // Заблокированный или удалённый почту не меняет: иначе он мог бы
      // «освободить» адрес, на который наложены санкции.
      const { data: me } = await supabase
        .from("users")
        .select("is_blocked, is_deleted")
        .eq("id", changingUserId)
        .maybeSingle();
      if (me?.is_blocked || me?.is_deleted) {
        return json({ error: "Смена почты недоступна. Напишите администрации." }, 403);
      }
      if ((authData.user.email || "").toLowerCase() === normalizedEmail) {
        return json({ error: "Это и так ваша текущая почта" }, 400);
      }
      const { data: taken } = await supabase
        .from("users")
        .select("id")
        .eq("email", normalizedEmail)
        .neq("id", changingUserId)
        .limit(1)
        .maybeSingle();
      if (taken) {
        return json({ error: "Эта почта уже занята другим участником" }, 409);
      }
    }

    // Восстановление пароля (25.12.2026): чей это адрес. Удалённым — нет.
    // Если адреса нет среди участников, отвечаем «отправлено» БЕЗ письма:
    // по ответу нельзя узнать, зарегистрирован ли человек.
    let resetUserId: string | null = null;
    if (purpose === "reset_password" || action === "reset_password") {
      const { data: owner } = await supabase
        .from("users")
        .select("id, is_deleted")
        .eq("email", normalizedEmail)
        .maybeSingle();
      resetUserId = owner && !owner.is_deleted ? owner.id : null;
      if (action === "send" && !resetUserId) {
        return json({ sent: true });
      }
    }

    if (action === "send") {
      // Защита от спама: не чаще одного письма в минуту
      const { data: recent } = await supabase
        .from("email_verification_codes")
        .select("created_at")
        .eq("email", normalizedEmail)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (recent) {
        const secondsAgo =
          (Date.now() - new Date(recent.created_at).getTime()) / 1000;
        if (secondsAgo < RESEND_COOLDOWN_SECONDS) {
          return json(
            {
              error: `Код уже отправлен. Повторная отправка через ${Math.ceil(
                RESEND_COOLDOWN_SECONDS - secondsAgo,
              )} сек.`,
            },
            429,
          );
        }
      }

      // Старые коды этой почты больше не действуют
      await supabase
        .from("email_verification_codes")
        .delete()
        .eq("email", normalizedEmail);

      const newCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(
        Date.now() + CODE_TTL_MINUTES * 60 * 1000,
      ).toISOString();

      const { error: insertError } = await supabase
        .from("email_verification_codes")
        .insert({
          email: normalizedEmail,
          code: newCode,
          expires_at: expiresAt,
        });

      if (insertError) {
        return json({ error: "Не удалось создать код" }, 500);
      }

      try {
        const texts = purposeTexts(purpose);
        await sendViaYandex(
          normalizedEmail,
          `Mingi-Tau: code ${newCode}`,
          [
            `${texts.lead}: ${newCode}`,
            "",
            `Код действует ${CODE_TTL_MINUTES} минут.`,
            texts.ignore,
          ].join("\n"),
          buildHtml(newCode, purpose),
        );
      } catch (mailError) {
        console.error("почтальон: отправка не удалась:", mailError);
        return json(
          { error: "Письмо не отправилось. Попробуйте ещё раз через минуту." },
          502,
        );
      }

      return json({ sent: true });
    }

    if (
      action === "verify" ||
      action === "change_email" ||
      action === "reset_password"
    ) {
      const inputCode = String(code || "").trim();

      if (!inputCode) {
        return json({ error: "Введите код" }, 400);
      }

      // Новый пароль проверяем ДО кода, чтобы не тратить попытку.
      if (action === "reset_password") {
        const pass = String(newPassword || "");
        if (pass.length < 6) {
          return json(
            { error: "Пароль должен содержать минимум 6 символов" },
            400,
          );
        }
        if (!resetUserId) {
          return json({ error: "Код не найден. Запросите новый." }, 400);
        }
      }

      const { data: row } = await supabase
        .from("email_verification_codes")
        .select("*")
        .eq("email", normalizedEmail)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!row) {
        return json({ error: "Код не найден. Запросите новый." }, 400);
      }

      if (new Date(row.expires_at).getTime() < Date.now()) {
        return json({ error: "Код истёк. Запросите новый." }, 400);
      }

      if (row.attempts >= MAX_ATTEMPTS) {
        return json(
          { error: "Слишком много попыток. Запросите новый код." },
          429,
        );
      }

      if (row.code !== inputCode) {
        await supabase
          .from("email_verification_codes")
          .update({ attempts: row.attempts + 1 })
          .eq("id", row.id);

        return json({ error: "Неверный код" }, 400);
      }

      await supabase
        .from("email_verification_codes")
        .update({ verified: true })
        .eq("id", row.id);

      if (action === "verify") {
        return json({ verified: true });
      }

      // action === "reset_password": код верный — ставим новый пароль.
      if (action === "reset_password") {
        const { error: passError } = await supabase.auth.admin.updateUserById(
          resetUserId!,
          { password: String(newPassword) },
        );
        if (passError) {
          console.error("сброс пароля: auth не принял:", passError.message);
          const weak = /weak|short|least|characters/i.test(
            passError.message || "",
          );
          return json(
            {
              error: weak
                ? "Пароль слишком простой — придумайте другой"
                : "Не удалось сменить пароль. Попробуйте ещё раз.",
            },
            weak ? 400 : 500,
          );
        }
        await supabase
          .from("email_verification_codes")
          .delete()
          .eq("email", normalizedEmail);
        return json({ reset: true });
      }

      // action === "change_email": код верный — меняем почту входа и
      // почту в анкете. Служебный ключ: сторож анкеты (Веха 77) пишет
      // только прямые запросы людей, сюда он не вмешивается.
      const { error: authError } = await supabase.auth.admin.updateUserById(
        changingUserId!,
        { email: normalizedEmail, email_confirm: true },
      );
      if (authError) {
        console.error("смена почты: auth не принял:", authError.message);
        const taken = /already|registered|exists/i.test(authError.message || "");
        return json(
          { error: taken ? "Эта почта уже занята" : "Не удалось сменить почту" },
          taken ? 409 : 500,
        );
      }

      const { error: profileError } = await supabase
        .from("users")
        .update({ email: normalizedEmail, updated_at: new Date().toISOString() })
        .eq("id", changingUserId!);
      if (profileError) {
        console.error("смена почты: анкета не обновилась:", profileError.message);
      }

      await supabase
        .from("email_verification_codes")
        .delete()
        .eq("email", normalizedEmail);

      return json({ changed: true });
    }

    return json({ error: "Неизвестное действие" }, 400);
  } catch (e) {
    console.error("send-email-code error:", e);
    return json({ error: "Внутренняя ошибка почтальона" }, 500);
  }
});
