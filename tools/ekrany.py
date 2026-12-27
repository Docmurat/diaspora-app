# СНИМКИ ЭКРАНОВ для проверки вида (27.12.2026). Пользуется Claude;
# в приложение и на сайт не попадает. Настоящих данных и ключей здесь нет:
# сервер подменён выдуманными людьми, вход — ненастоящий.
#
#   1) собрать сайт с поддельным адресом сервера:
#      EXPO_PUBLIC_SUPABASE_URL=https://example.test \
#      EXPO_PUBLIC_SUPABASE_ANON_KEY=x npx expo export --platform web \
#        --output-dir /tmp/do
#   2) снять:      python3 tools/ekrany.py snyat /tmp/do /tmp/do-png
#      тёмная тема:  … snyat /tmp/do /tmp/do-green green   (или black)
#   3) после правки собрать в /tmp/posle, снять в /tmp/posle-png
#   4) сравнить:   python3 tools/ekrany.py sravnit /tmp/do-png /tmp/posle-png
#
# Нужны playwright (chromium) и pillow. Время «заморожено», движение
# выключено — одинаковый код даёт одинаковые снимки.
import base64, functools, http.server, json, os, sys, threading

ME = "00000000-0000-0000-0000-00000000000c"
NOW = "2026-12-27T12:00:00Z"


def b64(obj):
    return base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")


USER = {"id": ME, "email": "a@example.ru", "aud": "authenticated", "role": "authenticated",
        "app_metadata": {}, "user_metadata": {}, "created_at": "2026-01-01T00:00:00Z"}
SESSION = {"access_token": b64({"alg": "HS256", "typ": "JWT"}) + "."
           + b64({"sub": ME, "exp": 4000000000, "role": "authenticated"}) + ".x",
           "refresh_token": "r", "token_type": "bearer", "expires_in": 999999,
           "expires_at": 4000000000, "user": USER}
BASE = dict(is_deleted=False, is_blocked=False, is_demo=False, avatar_path=None,
            birth_date="1990-01-01", country="Россия, Россия", city="Черкесск, Москва",
            category="Медицина", profession="Стоматолог", telegram="primer", instagram=None,
            extra_info=None, moderation_status="approved", created_at="2026-01-01T00:00:00Z",
            last_seen_at="2026-12-27T11:00:00Z", phone_visible=True, has_whatsapp=False,
            bio="Помогу советом по лечению зубов, пишите в любое время",
            workplaces=[{"org": "Клиника «Пример»", "city": "Москва"}])
MYSELF = dict(BASE, id=ME, first_name="Иван", last_name="Образцов", role="owner",
              email="a@example.ru", moderation_notifications_enabled=True,
              users_private={"phone": "+70000000000"})
OTHER = dict(BASE, id="u1", first_name="Марьям", last_name="Примерова", role="user",
             email="b@example.ru", users_private={"phone": "+70000000001"})


def msg(i, sender, text, minutes, **extra):
    at = "2026-12-27T11:%02d:00Z" % minutes
    return dict(dict(id=i, chat_id="c1", sender_id=sender, text=text, created_at=at,
                     updated_at=at, is_deleted=False, edited_at=None, attachment_path=None,
                     attachment_type=None, attachment_name=None, attachment_size=None,
                     reply_to=None), **extra)


MESSAGES = [msg("m1", "u1", "Подскажите, во сколько завтра встреча?", 10),
            msg("m2", ME, "В шесть у входа", 20, edited_at=NOW),
            msg("m3", "u1", "Спасибо!", 30, reply_to="m2"),
            msg("m4", ME, "", 35, is_deleted=True),
            msg("m5", "u1", "📎 План.pdf", 40, attachment_path="x/1.pdf",
                attachment_type="file", attachment_name="План.pdf", attachment_size=340000)]
CHAT = dict(id="c1", chat_type="direct", last_message_text="Спасибо!", last_message_at=NOW,
            created_at=NOW, updated_at=NOW)
APPEAL = dict(id="a1", user_id="u1", status="open", assigned_to=None, assigned_name=None,
              taken_at=None, created_at="2026-12-26T10:00:00Z", author=OTHER, closed_at=None,
              closed_by=None, closed_by_name=None, review_note=None)
APPEAL_MSG = dict(id="am1", request_type="appeal", request_id="a1", author_role="user",
                  message="Не приходит код на почту", created_at="2026-12-26T10:00:00Z",
                  attachments=None)
POST = dict(id="p9", author_id="u1", status="active", type="question", kind="question",
            category="Медицина", title="", body="Посоветуйте хорошего врача",
            text="Посоветуйте хорошего врача", created_at="2026-12-26T10:00:00Z",
            archived_at=None, author=OTHER, users=OTHER, help_attachments=[], help_comments=[])


def answer(path, single):
    """Ответ «сервера» на запрос приложения."""
    if "/rpc/search_people" in path:
        people = [dict(OTHER, id="p%d" % k, first_name=n, last_name="Пример", match=1)
                  for k, n in enumerate("Марьям Аслан Мурат Зухра Алан Ислам".split())]
        return {"total": len(people), "items": people}
    if "/rpc/get_or_create_direct_chat" in path:
        return "c1"
    if "/rpc/" in path:
        return []
    table = path.split("/rest/v1/")[-1].split("?")[0]
    if table == "users":
        rows = [OTHER] if "u1" in path else [MYSELF] if "id=eq." in path else []
    elif table == "messages":
        rows = MESSAGES[::-1] if "desc" in path else MESSAGES
    elif table == "chat_participants":
        rows = [dict(chat_id="c1", user_id=u["id"], users=u, chats=CHAT, cleared_at=None,
                     last_read_at=NOW) for u in (MYSELF, OTHER)]
        if "user_id=eq." + ME in path:
            rows = rows[:1]
        elif "user_id=eq.u1" in path:
            rows = rows[1:]
    else:
        rows = {"chats": [CHAT], "help_posts": [POST], "favorites": [{"favorite_user_id": "p1"}],
                "appeals": [APPEAL] if "status=eq.open" in path else [],
                "moderation_messages": [APPEAL_MSG]}.get(table, [])
    return (rows[0] if rows else None) if single else rows


def route(r):
    q = r.request
    headers = {"access-control-allow-origin": "*", "access-control-allow-headers": "*",
               "access-control-allow-methods": "*", "access-control-expose-headers": "*",
               "content-range": "0-0/0"}
    if q.method == "OPTIONS":
        return r.fulfill(status=200, headers=headers)
    path = q.url.split("example.test")[1]
    if "/auth/v1/user" in path:
        return r.fulfill(status=200, headers=headers, json=USER)
    single = "vnd.pgrst.object" in (q.headers.get("accept") or "")
    r.fulfill(status=200, headers=headers, json=answer(path, single))


INSIDE = ["index", "help", "knowledge", "chats", "profile", "chat?userId=u1",
          "user-profile?id=u1", "help-post?id=p9", "edit-profile", "settings",
          "new-help-post", "moderation", "contact-admin", "suggest-resource", "suggest-event",
          "resource-edit", "event-edit", "invites", "notifications", "my-help-posts",
          "help-archive", "about-project", "report-user?userId=u1", "request-name-change",
          "terms", "privacy", "consent"]
OUTSIDE = ["welcome", "login", "register", "forgot-password", "request-invite"]


class Site(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        file = self.translate_path(self.path.split("?")[0])
        if not os.path.isfile(file):
            self.path = "/index.html"
        super().do_GET()

    def log_message(self, *_):
        pass


def snyat(build, out, tema="light", width=409, height=880):
    from playwright.sync_api import sync_playwright
    os.makedirs(out, exist_ok=True)
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Site, directory=build))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = "http://127.0.0.1:%d/" % server.server_port
    still = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for screens, logged in ((INSIDE, True), (OUTSIDE, False)):
            ctx = browser.new_context(viewport={"width": width, "height": height},
                                      reduced_motion="reduce", timezone_id="Europe/Moscow")
            ctx.route("**://example.test/**", route)
            ctx.add_init_script("localStorage.setItem('mingi-theme','%s')" % tema)
            # Подсказки по вкладкам закрыты — иначе они заслонят экраны.
            ctx.add_init_script("localStorage.setItem('mingi.tabGuides.v3',"
                                "'[\"index\",\"help\"]')")
            if logged:
                ctx.add_init_script("localStorage.setItem('sb-example-auth-token',%s)"
                                    % json.dumps(json.dumps(SESSION)))
            for name in screens:
                page = ctx.new_page()
                errors = []
                page.on("pageerror", lambda e: errors.append(str(e)[:200]))
                page.clock.set_fixed_time(NOW)
                page.goto(base + ("" if name == "index" else name))
                page.wait_for_timeout(6000 if name == "index" else 3500)
                page.add_style_tag(content=still)
                page.wait_for_timeout(200)
                file = name.split("?")[0].replace("/", "_") + ".png"
                page.screenshot(path=os.path.join(out, file))
                print(name, "→", page.evaluate("location.pathname"), errors or "")
                page.close()
            ctx.close()
        browser.close()
    server.shutdown()


def sravnit(a, b):
    from PIL import Image, ImageChops
    bad = 0
    for file in sorted(set(os.listdir(a)) | set(os.listdir(b))):
        try:
            x, y = (Image.open(os.path.join(d, file)).convert("RGB") for d in (a, b))
        except FileNotFoundError:
            print("НЕТ ПАРЫ", file); bad += 1; continue
        # Разница в 1–2 ступени цвета или в пару точек — дрожание
        # сглаживания, не ошибка (проверено на двух съёмках одного кода).
        if x.size != y.size:
            box = "размер"
        else:
            bands = ImageChops.difference(x, y).split()
            diff = ImageChops.lighter(ImageChops.lighter(bands[0], bands[1]), bands[2])
            mask = diff.point(lambda v: 255 if v > 2 else 0)
            points = mask.histogram()[255]
            box = "%d точек, %s" % (points, mask.getbbox()) if points > 20 else None
        if box:
            bad += 1
            print("ОТЛИЧАЕТСЯ", file, box)
    print("Отличий:", bad)


if __name__ == "__main__":
    {"snyat": snyat, "sravnit": sravnit}[sys.argv[1]](*sys.argv[2:5])
