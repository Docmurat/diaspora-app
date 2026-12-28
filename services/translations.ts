// АВТОСГЕНЕРИРОВАНО из сводной таблицы переводов Вехи 64 (правки Мурата = финал).
// НЕ править вручную построчно: источник истины — Excel-таблица у владельца.
// en/kb, равные null, показываются по-русски (решения владельца: юртексты и т.п.).

export type Lang = "ru" | "en" | "kb";

export type Entry = { ru: string; en: string | null; kb: string | null };

export const STRINGS: Record<string, Entry> = {
  "common.appName": { ru: "Минги-Тау", en: "Mingi-Tau", kb: "Минги-Тау" },
  "common.brandCaps": { ru: "МИНГИ·ТАУ", en: "MINGI·TAU", kb: "МИНГИ·ТАУ" },
  "common.continue": { ru: "Продолжить", en: "Continue", kb: "Андан ары" },
  "common.back": { ru: "Назад", en: "Back", kb: "Артха" },
  "common.next": { ru: "Далее", en: "Next", kb: "Алгъа" },
  "common.done": { ru: "Готово", en: "Done", kb: "Болду" },
  "common.sending": { ru: "Отправка...", en: "Sending...", kb: "Ийиледи..." },
  "common.checking": {
    ru: "Проверка...",
    en: "Checking...",
    kb: "Тинтиледи...",
  },
  "common.logout": { ru: "Выйти", en: "Log out", kb: "Чыгъаргъа" },
  "common.errorHint": {
    ru: "Если вы считаете, что произошла ошибка, напишите администрации — мы разберёмся.",
    en: "If you believe this is a mistake, write to the administration — we will look into it.",
    kb: "Терслик болгъанды деб сагъыш этсегиз, администрациягъа джазыгъыз- биз джарашдырырбыз",
  },
  "welcome.tagline1": {
    ru: "КАРАЧАЕВО·БАЛКАРСКОЕ",
    en: "KARACHAY·BALKAR",
    kb: "КЪАРАЧАЙ·МАЛКЪАР",
  },
  "welcome.tagline2": { ru: "СООБЩЕСТВО", en: "COMMUNITY", kb: "ДЖАМАГЪАТ" },
  "welcome.chip.people": {
    ru: "Свои люди",
    en: "Our people",
    kb: "Кесибизни адамла",
  },
  "welcome.chip.mutualHelp": {
    ru: "Взаимопомощь",
    en: "Mutual support",
    kb: "Бир биринге болушуу",
  },
  "welcome.chip.closedCircle": {
    ru: "Закрытый круг",
    en: "Private circle",
    kb: "Кесибизни арабызда",
  },
  "welcome.signIn": { ru: "Войти", en: "Sign in", kb: "Кирирге" },
  "welcome.signUp": { ru: "Регистрация", en: "Sign up", kb: "Джазылыу" },
  "welcome.inviteOnly": {
    ru: "Только по приглашению",
    en: "By invitation only",
    kb: "Джангыз чакъырыу бла",
  },
  "welcome.memberCount": {
    ru: "· нас уже {N}",
    en: "· {N} of us already",
    kb: "· энди биз — {N}",
  },
  "welcome.privacyLink": {
    ru: "Конфиденциальность",
    en: "Privacy Policy",
    kb: null,
  },
  "welcome.termsLink": { ru: "Соглашение", en: "Terms of Use", kb: null },
  "welcome.founder": {
    ru: "Основатель — Мурат Курджиев",
    en: "Founder — Murat Kurdzhiev",
    kb: "Къурагъан — Мурат Курджиев",
  },
  "login.title": { ru: "Вход", en: "Sign in", kb: "Кириу" },
  "login.email": {
    ru: "Электронная почта",
    en: "Email",
    kb: "электронная почта",
  },
  "login.password": { ru: "Пароль", en: "Password", kb: "Пароль" },
  "login.error.empty": {
    ru: "Введите email и пароль",
    en: "Enter your email and password",
    kb: "Email бла паролну джазыгъыз",
  },
  "login.error.noProfile": {
    ru: "Профиль пользователя не найден",
    en: "User profile not found",
    kb: "Профиль табылмады",
  },
  "login.error.restricted": {
    ru: "Доступ к аккаунту ограничен",
    en: "Access to this account is restricted",
    kb: "Аккаунтха кириу тыйылыб турады",
  },
  // «Забыли пароль?» (25.12.2026). Карачаевский — позже (пока по-русски).
  "login.forgotLink": {
    ru: "Забыли пароль?",
    en: "Forgot your password?",
    kb: null,
  },
  "forgot.title": {
    ru: "Восстановление пароля",
    en: "Reset password",
    kb: null,
  },
  "forgot.step1": {
    ru: "Введите почту, с которой вы регистрировались. Мы пришлём на неё код.",
    en: "Enter the email you registered with. We will send a code to it.",
    kb: null,
  },
  "forgot.sendCode": { ru: "Получить код", en: "Get code", kb: null },
  "forgot.step2": {
    ru: "Если эта почта есть в «Минги-Тау», на неё пришёл код из 6 цифр (проверьте и «Спам»). Введите его и придумайте новый пароль.",
    en: "If this email is registered in Mingi-Tau, a 6-digit code has been sent to it (check Spam too). Enter it and choose a new password.",
    kb: null,
  },
  "forgot.code": { ru: "Код из письма", en: "Code from the email", kb: null },
  "forgot.save": {
    ru: "Сменить пароль и войти",
    en: "Change password and sign in",
    kb: null,
  },
  "forgot.resend": {
    ru: "Отправить код ещё раз",
    en: "Send the code again",
    kb: null,
  },
  "forgot.otherEmail": {
    ru: "Указать другую почту",
    en: "Use a different email",
    kb: null,
  },
  "forgot.error.email": {
    ru: "Введите почту",
    en: "Enter your email",
    kb: null,
  },
  "forgot.error.code": {
    ru: "Введите код из письма",
    en: "Enter the code from the email",
    kb: null,
  },
  "forgot.done": {
    ru: "Пароль изменён. Входим…",
    en: "Password changed. Signing in…",
    kb: null,
  },
  "forgot.doneManual": {
    ru: "Пароль изменён. Войдите с новым паролем.",
    en: "Password changed. Sign in with your new password.",
    kb: null,
  },
  "login.noAccountLink": {
    ru: "Нет аккаунта? Ввести инвайт-код",
    en: "No account? Enter an invite code",
    kb: "Аккаунтугъуз джокъмуду? Чакъырыу кодну джазыгъыз",
  },
  "invite.title": { ru: "Приглашение", en: "Invitation", kb: "Чакъырыу" },
  "invite.codePlaceholder": {
    ru: "Инвайт-код",
    en: "Invite code",
    kb: "Чакъырыу код",
  },
  "invite.error.empty": {
    ru: "Введите инвайт-код",
    en: "Enter your invite code",
    kb: "Чакъырыу кодну джазыгъыз",
  },
  "invite.noInvite": {
    ru: "Нет инвайта?",
    en: "Don't have an invite?",
    kb: "Чакъырыуугъуз джокъмуду?",
  },
  "invite.leaveRequest": {
    ru: "Оставить заявку",
    en: "Leave a request",
    kb: "заявка къоюгъуз",
  },
  "request.title": { ru: "Заявка", en: "Request", kb: "заявка" },
  "request.description": {
    ru: "Если у вас нет приглашения, оставьте заявку. Укажите имя и один способ связи: телефон или Telegram.",
    en: "If you don't have an invitation, leave a request. Provide your name and one way to reach you: phone or Telegram.",
    kb: "Чакъырыуугъуз джокъ эсе, заявка къоюгъуз. Атыгъызны эмда сизни бла селешир мадарны джазыгъыз: телефон неда Telegram.",
  },
  "request.name": { ru: "Ваше имя", en: "Your name", kb: "Атыгъыз" },
  "request.contact": {
    ru: "Телефон или Telegram",
    en: "Phone or Telegram",
    kb: "Телефон неда Telegram",
  },
  "request.about": {
    ru: "Кто вы и чем можете быть полезны (необязательно)",
    en: "Who you are and how you could contribute (optional)",
    kb: "Сиз кимсиз эмда не бла болушаллыкъсыз (борчлу тюлдю)",
  },
  "request.submit": {
    ru: "Отправить заявку",
    en: "Send request",
    kb: "Заявканы иерге",
  },
  "request.success.title": {
    ru: "Заявка отправлена",
    en: "Request sent",
    kb: "Заявка ийилди",
  },
  "request.success.text": {
    ru: "Мы рассмотрим её и свяжемся с вами.",
    en: "We will review it and get back to you.",
    kb: "Биз анга къарарбыз эмда сизни бла байламлы болурбуз.",
  },
  "request.error.send": {
    ru: "Не удалось отправить заявку",
    en: "Couldn't send the request",
    kb: "Заявка ийилмеди",
  },
  "register.title": { ru: "Регистрация", en: "Sign up", kb: "Джазылыу" },
  // Веха 85. Карачаевский — от владельца (пока русский).
  "form.occupation": {
    ru: "СФЕРА И ПРОФЕССИЯ",
    en: "FIELD AND PROFESSION",
    kb: null,
  },
  "work.title": {
    ru: "Где вы работаете?",
    en: "Where do you work?",
    kb: null,
  },
  "work.labelStudent": {
    ru: "МЕСТО УЧЁБЫ ИЛИ РАБОТЫ",
    en: "PLACE OF STUDY OR WORK",
    kb: null,
  },
  "work.titleStudent": {
    ru: "Где вы учитесь или работаете?",
    en: "Where do you study or work?",
    kb: null,
  },
  "work.ph.orgStudent": {
    ru: "Место учёбы или работы (название)",
    en: "Place of study or work (name)",
    kb: null,
  },
  "work.optional": {
    ru: "Необязательно — можно пропустить и указать позже в профиле.",
    en: "Optional — you can skip this and add it later in your profile.",
    kb: null,
  },
  "work.hint": {
    ru: "По месту работы вас смогут найти в поиске, например: «Больница имени Калинина, Самара».",
    en: "People will be able to find you by workplace, e.g. “City Hospital, Istanbul”.",
    kb: null,
  },
  "work.skip": {
    ru: "Пропустить",
    en: "Skip",
    kb: null,
  },
  "work.label": {
    ru: "МЕСТО РАБОТЫ",
    en: "WORKPLACE",
    kb: null,
  },
  "work.remove": {
    ru: "Убрать",
    en: "Remove",
    kb: null,
  },
  "work.ph.org": {
    ru: "Место работы (название)",
    en: "Workplace (name)",
    kb: null,
  },
  "work.add": {
    ru: "＋ Работаю ещё в одном месте",
    en: "＋ I also work elsewhere",
    kb: null,
  },
  "work.error.org": {
    ru: "Напишите название места работы полностью",
    en: "Enter the full name of the workplace",
    kb: null,
  },
  "work.error.city": {
    ru: "Выберите город для каждого места работы",
    en: "Choose a city for each workplace",
    kb: null,
  },
  "work.cityPick": {
    ru: "В каком городе это место работы?",
    en: "Which city is this workplace in?",
    kb: null,
  },
  "work.otherCity": {
    ru: "Другой город",
    en: "Another city",
    kb: null,
  },
  "work.remoteHint": {
    ru: "Работаете удалённо или город не указан выше — нажмите «Другой город».",
    en: "Working remotely, or the city is not listed above? Tap “Another city”.",
    kb: null,
  },
  "work.ph.city": {
    ru: "Город места работы",
    en: "Workplace city",
    kb: null,
  },
  "work.banner": {
    ru: "Укажите место работы, чтобы вас могли найти в поиске",
    en: "Add your workplace so people can find you",
    kb: null,
  },
  "work.bannerAdd": {
    ru: "Указать",
    en: "Add",
    kb: null,
  },
  "profile.h.work": {
    ru: "МЕСТО РАБОТЫ",
    en: "WORKPLACE",
    kb: null,
  },
  "people.maybe": {
    ru: "Возможно, подойдёт",
    en: "Possible matches",
    kb: null,
  },
  "register.stepOf": {
    ru: "ШАГ {N} ИЗ 4",
    en: "STEP {N} OF 4",
    kb: "АТЛАМ {N} / 4",
  },
  "register.requiredHint": {
    ru: "Поля со звёздочкой (*) обязательны",
    en: "Fields marked with (*) are required",
    kb: "Джулдузчукъ (*) бла белгиленнген джерле борчлудула",
  },
  // Фото профиля (28.12.2026). Карачаевский — от владельца.
  "photo.add": {
    ru: "Добавить фото",
    en: "Add a photo",
    kb: null,
  },
  "photo.change": {
    ru: "Изменить фото",
    en: "Change photo",
    kb: null,
  },
  "photo.why": {
    ru: "Так вас быстрее узнают родные и знакомые",
    en: "It helps friends and relatives recognise you",
    kb: null,
  },
  "photo.error": {
    ru: "Фото не загрузилось. Попробуйте ещё раз",
    en: "The photo didn’t load. Please try again",
    kb: null,
  },
  "photo.failedLater": {
    ru: "Фото не загрузилось. Его можно будет добавить позже в профиле",
    en: "Your photo didn't load. You can add it later in your profile",
    kb: null,
  },
  "photo.tapToAdd": {
    ru: "Нажмите на кружок, чтобы добавить фото",
    en: "Tap the circle to add a photo",
    kb: null,
  },
  "register.addPhoto": {
    ru: "Добавить фото профиля",
    en: "Add a profile photo",
    kb: "Профильге сурат къошаргъа",
  },
  "register.ph.email": {
    ru: "Электронная почта *",
    en: "Email *",
    kb: "Электронная почта *",
  },
  "register.ph.password": { ru: "Пароль *", en: "Password *", kb: "Пароль *" },
  // Подтверждение пароля при регистрации (25.12.2026).
  "register.ph.password2": {
    ru: "Повторите пароль *",
    en: "Repeat password *",
    kb: "Паролну джангыдан джазыгъыз *",
  },
  "register.error.passShort": {
    ru: "Пароль должен содержать минимум 6 символов.",
    en: "The password must contain at least 6 characters.",
    kb: "Пароль эм азында 6 белгиден болургъа керекди.",
  },
  "register.error.passMismatch": {
    ru: "Пароли не совпадают. Проверьте, нажав на глазик.",
    en: "The passwords do not match. Tap the eye icon to check.",
    kb: null,
  },
  "login.showPassword": {
    ru: "Показать пароль",
    en: "Show password",
    kb: null,
  },
  "register.ph.phone": {
    ru: "Номер телефона *",
    en: "Phone number *",
    kb: "Телефон номер *",
  },
  "register.ph.firstName": { ru: "Имя *", en: "First name *", kb: "Ат *" },
  "register.ph.lastName": {
    ru: "Фамилия *",
    en: "Last name *",
    kb: "Тукъум *",
  },
  "register.ph.birthDate": {
    ru: "Дата рождения (ДД.ММ.ГГГГ) *",
    en: "Date of birth (DD.MM.YYYY) *",
    kb: "Туугъан кюн (ДД.ММ.ГГГГ) *",
  },
  "register.phoneVisible.title": {
    ru: "Показывать номер в профиле",
    en: "Show my number in the profile",
    kb: "Номерни профильде кёргюзюрге",
  },
  "register.phoneVisible.hint": {
    ru: "Выключите, чтобы номер был доступен только администрации",
    en: "Turn off to make the number visible to the administration only",
    kb: "Номер джангыз администрациягъа кёрюнюр ючюн, джукълатыгъыз",
  },
  "register.whatsapp.title": {
    ru: "У меня есть WhatsApp",
    en: "I have WhatsApp",
    kb: "Менде WhatsApp барды",
  },
  "register.whatsapp.hint": {
    ru: "При открытом номере в анкете появится кнопка WhatsApp",
    en: "If your number is visible, a WhatsApp button will appear in your profile",
    kb: "Номер ачыкъ эсе, анкетада WhatsApp кнопка чыгъарыкъды",
  },
  "register.code.sentTo": {
    ru: "Мы отправили 6-значный код на {почта}",
    en: "We sent a 6-digit code to {почта}",
    kb: "Биз 6 белгили кодну бу адресге ийгенбиз:",
  },
  "register.code.placeholder": {
    ru: "Код из письма",
    en: "Code from the email",
    kb: "Письмодагъы код",
  },
  "register.code.hint": {
    ru: "Код действует 10 минут. Письмо не пришло? Проверьте папку «Спам»",
    en: "The code is valid for 10 minutes. No email? Check your Spam folder",
    kb: "Код 10 минут ишлейди. Письмо келмеди эсе, «Спам» папкагъа къарагъыз",
  },
  "register.code.confirm": {
    ru: "Подтвердить",
    en: "Confirm",
    kb: "Бегитирге",
  },
  "register.code.resendIn": {
    ru: "Запросить новый код можно через {N} сек",
    en: "You can request a new code in {N} sec",
    kb: "Джангы кодну {N} секунддан сора тилерге боллукъду",
  },
  "register.code.resend": {
    ru: "Отправить код ещё раз",
    en: "Send the code again",
    kb: "Кодну дагъыда бир кере иерге",
  },
  "register.code.changeEmail": {
    ru: "Изменить почту",
    en: "Change email",
    kb: "Почтаны тюрлендирирге",
  },
  "register.code.sending": {
    ru: "Отправка кода...",
    en: "Sending the code...",
    kb: "Код ийиледи...",
  },
  "register.ph.category": {
    ru: "Сфера деятельности *",
    en: "Field of work *",
    kb: "Джумушугъуз *",
  },
  "register.ph.profession": {
    ru: "Профессия *",
    en: "Profession *",
    kb: "Усталыкъ *",
  },
  "register.ph.studentOf": {
    ru: "Например: студент-медик *",
    en: "E.g. medical student *",
    kb: null,
  },
  "register.ph.bio": {
    ru: "Чем я могу быть полезен сообществу? *",
    en: "How can I help the community? *",
    kb: "Не бла болушаллыкъма *",
  },
  "register.ph.telegram": {
    ru: "Telegram, например @murat123",
    en: "Telegram, e.g. @murat123",
    kb: "Telegram: @murat123",
  },
  "register.ph.instagram": {
    ru: "Instagram, например @murat123",
    en: "Instagram, e.g. @murat123",
    kb: "Instagram: @murat123",
  },
  "register.consent.pdn": {
    ru: "Я даю согласие на обработку моих персональных данных (текст согласия)",
    en: "I consent to the processing of my personal data (consent text)",
    kb: null,
  },
  "register.consent.terms": {
    ru: "Принимаю Пользовательское соглашение и ознакомлен(а) с Политикой конфиденциальности",
    en: "I accept the Terms of Use and have read the Privacy Policy",
    kb: null,
  },
  "register.consent.memo": {
    ru: "Меморандум «Минги-Тау» — прочитать и принять",
    en: "The Mingi-Tau Memorandum — read and accept",
    kb: null,
  },
  "register.consent.memoDone": {
    ru: "Меморандум «Минги-Тау» принят",
    en: "The Mingi-Tau Memorandum accepted",
    kb: null,
  },
  "register.error.fillAll": {
    ru: "Заполните все обязательные поля",
    en: "Fill in all required fields",
    kb: "Борчлу джерлени толтуругъуз",
  },
  "register.error.birthFormat": {
    ru: "Дата рождения должна быть в формате ДД.ММ.ГГГГ",
    en: "Date of birth must be in DD.MM.YYYY format",
    kb: "Туугъан кюн ДД.ММ.ГГГГ халда болургъа керекди",
  },
  "register.error.emailTaken": {
    ru: "Эта почта уже используется",
    en: "This email is already in use",
    kb: "Бу почта хайырланыбды",
  },
  "register.error.inviteLost": {
    ru: "Инвайт-код не найден. Вернитесь и введите код заново.",
    en: "Invite code not found. Go back and enter the code again.",
    kb: "Чакъырыу код табылмады. Артха къайтыб, кодну джангыдан джазыгъыз.",
  },
  "register.error.consents": {
    ru: "Для регистрации отметьте все три пункта: согласие на обработку данных, принятие соглашения и Меморандум сообщества",
    en: "To sign up, check all three items: consent to data processing, acceptance of the Terms, and the Community Memorandum",
    kb: "Джазылыу етер ючюн юч пунктха белги салыгъыз: данныйлеригизни обработкасына разылыкъ, соглашения бла меморандумгъа разылыкъ",
  },
  "register.error.categoryFromList": {
    ru: "Выберите сферу деятельности из списка",
    en: "Choose a field of work from the list",
    kb: "Ишни тюрлюсюн тизмеден сайлагъыз",
  },
  "register.error.wrongCode": {
    ru: "Неверный код",
    en: "Incorrect code",
    kb: "Код терсди",
  },
  "register.error.sendCode": {
    ru: "Не удалось отправить код",
    en: "Couldn't send the code",
    kb: "Код ийилалмады",
  },
  "register.error.server": {
    ru: "Не удалось связаться с сервером. Попробуйте ещё раз.",
    en: "Couldn't reach the server. Please try again.",
    kb: "Сервер бла байламлыкъ болмады. Дагъыда бир кере кёрюгюз.",
  },
  "register.gallery.title": {
    ru: "Нет доступа",
    en: "No access",
    kb: "Эркинлик джокъду",
  },
  "register.gallery.text": {
    ru: "Нужно разрешение на доступ к галерее.",
    en: "Permission to access the photo library is needed.",
    kb: "Галереягъа кирирге эркинлик керекди.",
  },
  "pending.title.waiting": {
    ru: "На рассмотрении",
    en: "Under review",
    kb: "Къарала турады",
  },
  "pending.title.revision": {
    ru: "Нужна доработка",
    en: "Changes needed",
    kb: "Тюзетиу керекди",
  },
  "pending.title.rejected": {
    ru: "Анкета отклонена",
    en: "Application declined",
    kb: "Анкета алынмады",
  },
  "pending.text.waiting": {
    ru: "Спасибо за регистрацию. Сейчас ваша анкета проверяется модератором.",
    en: "Thank you for signing up. Your application is now being reviewed by a moderator.",
    kb: "Джазылгъаныгъыз ючюн сау болугъуз. Энди анкетагъызгъа модератор къарайды.",
  },
  "pending.text.revision": {
    ru: "Исправьте данные, затем отправьте анкету на повторное рассмотрение.",
    en: "Correct your details, then resubmit the application for review.",
    kb: "Данныйлеригизни тюз этигиз, андан сора анкетаны джангыдан ийигиз",
  },
  "pending.text.resubmitted": {
    ru: "Исправления отправлены модератору. Как только он проверит анкету, экран обновится сам.",
    en: "Your corrections have been sent to the moderator. Once the application is reviewed, this screen will update automatically.",
    kb: "Тюзетиуле модераторгъа ийилдиле. Ол анкетагъа къарагъанлай, экран кеси джангырыр.",
  },
  "pending.text.rejected": {
    ru: "Модератор отклонил вашу анкету. Ознакомьтесь с комментарием ниже. Вы можете исправить анкету и подать заявку повторно.",
    en: "The moderator has declined your application. Please read the comment below. You can correct the application and submit it again.",
    kb: "Модератор анкетагъызны алмады. Тюбюндеги комментарийге къарагъыз. Анкетаны тюз этиб, джангыдан иерге боллукъсуз.",
  },
  "pending.autoHint": {
    ru: "Как только анкету одобрят, экран обновится сам",
    en: "Once your application is approved, this screen will update automatically",
    kb: "Анкета алыннганлай, экран кеси джангырыр",
  },
  "pending.moderatorMsg": {
    ru: "СООБЩЕНИЕ МОДЕРАТОРА",
    en: "MESSAGE FROM THE MODERATOR",
    kb: "Модераторну джууабы",
  },
  "pending.systemMsg": {
    ru: "СИСТЕМНОЕ СООБЩЕНИЕ",
    en: "SYSTEM MESSAGE",
    kb: "СИСТЕМА БИЛДИРИУ",
  },
  "pending.fixProfile": {
    ru: "Исправить анкету",
    en: "Correct the application",
    kb: "Анкетаны тюзетирге",
  },
  "pending.msgLabel": {
    ru: "Сообщение модератору (необязательно)",
    en: "Message to the moderator (optional)",
    kb: "Модераторгъа письмо",
  },
  "pending.msgPh.revision": {
    ru: "Например: исправил город и профессию",
    en: "For example: corrected my city and profession",
    kb: "Сёз ючюн: шахар бла усталыкъны тюз этдим",
  },
  "pending.msgPh.rejected": {
    ru: "Например: объясните, почему заявку стоит пересмотреть",
    en: "For example: explain why the application should be reconsidered",
    kb: "Сёз ючюн: заявкагъа джангыдан нек къараргъа кереклисин ангылатыгъыз",
  },
  "pending.resubmit.revision": {
    ru: "Отправить повторно",
    en: "Resubmit",
    kb: "Джангыдан иерге",
  },
  "pending.resubmit.rejected": {
    ru: "Подать заявку повторно",
    en: "Submit the application again",
    kb: "Заявканы джангыдан иерге",
  },
  "pending.contactAdmin": {
    ru: "Связаться с администратором",
    en: "Contact the administrator",
    kb: "Администратор бла байламлы болургъа",
  },
  "pending.error.noProfile": {
    ru: "Профиль не найден",
    en: "Profile not found",
    kb: "Профиль табылмады",
  },
  "pending.error.resubmit": {
    ru: "Не удалось отправить анкету повторно",
    en: "Couldn't resubmit the application",
    kb: "Анкета джангыдан ийилалмады",
  },
  "pending.auto.rejectedTrail": {
    ru: "Заявка подана повторно после отклонения.",
    en: null,
    kb: null,
  },
  "pending.auto.revisionTrail": {
    ru: "Анкета отправлена повторно после исправлений.",
    en: null,
    kb: null,
  },
  "deleted.title": {
    ru: "Профиль удалён",
    en: "Profile deleted",
    kb: "Профиль кетерилгенди",
  },
  "deleted.text": {
    ru: "Ваш профиль удалён администрацией и больше недоступен в сообществе.",
    en: "Your profile has been deleted by the administration and is no longer available in the community.",
    kb: "Профилигизни администрация кетергенди, эмда ол джамагъатда энди джокъду.",
  },
  "deleted.contactAdmin": {
    ru: "Связаться с администрацией",
    en: "Contact the administration",
    kb: "Администрация бла байламлы болургъа",
  },
  "restricted.title": {
    ru: "Доступ ограничен",
    en: "Access restricted",
    kb: "Кириу тыйылыбды",
  },
  "restricted.text": {
    ru: "Ваш доступ к сообществу временно ограничен.",
    en: "Your access to the community is temporarily restricted.",
    kb: "Джамагъатха кириуюгюз бир кёзюуге дери тыйылыбды",
  },
  "restricted.writeAdmin": {
    ru: "Написать администрации",
    en: "Write to the administration",
    kb: "Администрациягъа джазаргъа",
  },
  "restricted.logoutFull": {
    ru: "Выйти из аккаунта",
    en: "Log out",
    kb: "Аккаунтдан чыгъаргъа",
  },
  "common.ageSuffix": {
    ru: "{возраст} лет",
    en: "{возраст} y.o.",
    kb: "{возраст} джыл",
  },
  "common.error": { ru: "Ошибка", en: "Error", kb: "Терслик" },
  "common.done2": { ru: "Готово", en: "Done", kb: "этилди" },
  "common.cancel": { ru: "Отмена", en: "Cancel", kb: "Тохтатыргъа" },
  "common.close": { ru: "Закрыть", en: "Close", kb: null },
  // Просмотр фото (25.12.2026).
  "viewer.photo": { ru: "Фото", en: "Photo", kb: null },
  "viewer.save": { ru: "Сохранить", en: "Save", kb: null },
  "viewer.savedToGallery": {
    ru: "Сохранено в галерею",
    en: "Saved to gallery",
    kb: null,
  },
  "viewer.downloaded": { ru: "Фото скачано", en: "Photo downloaded", kb: null },
  "viewer.noPermission": {
    ru: "Нет доступа к галерее — разрешите в настройках телефона",
    en: "No access to the gallery — allow it in the phone settings",
    kb: null,
  },
  "viewer.saveFailed": {
    ru: "Не удалось сохранить фото",
    en: "Could not save the photo",
    kb: null,
  },
  "common.backArrow": { ru: "← Назад", en: "← Back", kb: "← Артха" },
  "common.notFound.member": {
    ru: "Профиль не найден",
    en: "Profile not found",
    kb: "Профиль табылмады",
  },
  "people.title": { ru: "Поиск", en: "Search", kb: "Излеу" },
  "people.searchPh": {
    ru: "Например: стоматолог Москва",
    en: "For example: dentist Moscow",
    kb: "Сёз ючюн: тиш доктор Москва",
  },
  "people.tab.all": { ru: "Все", en: "All", kb: "Бары" },
  "people.tab.saved": { ru: "Избранные", en: "Saved", kb: "Сайланнганла" },
  "people.support": {
    ru: "Помочь проекту",
    en: "Support the project",
    kb: "Проектге болушургъа",
  },
  "people.supportHint": {
    ru: "Идеи, замечания, поддержка проекта",
    en: "Ideas, feedback, project support",
    kb: "Идеяла, эсгертиуле, проектге болушлукъ",
  },
  "people.counterLabel": {
    ru: "Нас уже",
    en: "We are already",
    kb: "Энди биз —",
  },
  "people.empty.saved": {
    ru: "В избранных пока никого нет. Отмечайте людей закладкой — они появятся здесь.",
    en: "No one saved yet. Bookmark people and they will appear here.",
    kb: "Сайланнганлада алкъын киши джокъду. Адамланы белги бла белгилегиз — ала мында чыгъарла.",
  },
  "people.empty.search": {
    ru: "Ничего не найдено",
    en: "Nothing found",
    kb: "Джукъ табылмады",
  },
  "profile.h.profession": { ru: "ПРОФЕССИЯ", en: "PROFESSION", kb: "УСТАЛЫКЪ" },
  "profile.h.location": {
    ru: "ГДЕ МОЖНО МЕНЯ НАЙТИ?",
    en: "WHERE CAN YOU FIND ME?",
    kb: null,
  },
  "profile.h.email": { ru: "ПОЧТА", en: "EMAIL", kb: "ПОЧТА" },
  "profile.h.phone": { ru: "ТЕЛЕФОН", en: "PHONE", kb: "ТЕЛЕФОН" },
  "profile.h.contacts": { ru: "СВЯЗЬ", en: "CONTACTS", kb: "БАЙЛАМЛЫКЪ" },
  "profile.h.extra": { ru: "ДОПОЛНИТЕЛЬНО", en: "MORE", kb: "Дагъыда" },
  "profile.h.regDate": {
    ru: "ДАТА РЕГИСТРАЦИИ",
    en: "REGISTRATION DATE",
    kb: "ДЖАЗЫЛГЪАН КЮН",
  },
  "profile.h.invitedBy": { ru: "ПРИГЛАСИЛ", en: "INVITED BY", kb: "чакъырды" },
  "profile.h.copyBio": { ru: "Описание", en: "About", kb: "кесини юсюнден" },
  "profile.notSpecified": {
    ru: "Не указано",
    en: "Not specified",
    kb: "Джазылмагъанды",
  },
  "profile.unknownDate": { ru: "Неизвестно", en: "Unknown", kb: "Белгисиз" },
  "profile.noName": { ru: "Без имени", en: "No name", kb: "Атсыз" },
  "profile.write": { ru: "Написать", en: "Message", kb: "Джазаргъа" },
  "profile.edit": { ru: "Редактировать", en: "Edit", kb: "Тюрлендирирге" },
  "profile.invites": { ru: "Инвайты", en: "Invites", kb: "Чакъырыула" },
  "profile.report": { ru: "Пожаловаться", en: "Report", kb: "Тарыгъыргъа" },
  "profile.block": { ru: "Заблокировать", en: "Block", kb: "Блок этерге" },
  "profile.unblock": {
    ru: "Снять блокировку",
    en: "Unblock",
    kb: "Блокну алыргъа",
  },
  "profile.blockedLine": {
    ru: "Участник заблокирован",
    en: "This member is blocked",
    kb: "Адам блок этилгенди",
  },
  "profile.blocked.title": {
    ru: "Участник заблокирован",
    en: "Member blocked",
    kb: "Адам блок этилгенди",
  },
  "profile.blocked.text": {
    ru: "Теперь он не сможет вам писать и не увидит ваши контакты.",
    en: "They will no longer be able to message you or see your contacts.",
    kb: "Энди ол сизге джазалмаз эмда контактларыгъызны кёрмез.",
  },
  "profile.unblocked.text": {
    ru: "Участник снова доступен для общения.",
    en: "You can now communicate with this member again.",
    kb: "Адам бла джангыдан сёлеширге боллукъду.",
  },
  "profile.copy.nothing": {
    ru: "Нечего копировать",
    en: "Nothing to copy",
    kb: "Копия этерге джукъ джокъду",
  },
  "profile.copy.done": { ru: "Скопировано", en: "Copied", kb: "Копия этилди" },
  "profile.copy.doneText": {
    ru: "{label} скопировано",
    en: "{label} copied",
    kb: "{label} копия этилди",
  },
  "profile.copy.fail": {
    ru: "Не удалось скопировать текст",
    en: "Couldn't copy the text",
    kb: "Текст копия этилмеди",
  },
  "profile.open.instagram": {
    ru: "Не удалось открыть Instagram",
    en: "Couldn't open Instagram",
    kb: "Instagram ачылмады",
  },
  "profile.open.telegram": {
    ru: "Не удалось открыть Telegram",
    en: "Couldn't open Telegram",
    kb: "Telegram ачылмады",
  },
  "profile.open.whatsapp": {
    ru: "Не удалось открыть WhatsApp",
    en: "Couldn't open WhatsApp",
    kb: "WhatsApp ачылмады",
  },
  "profile.open.mail": {
    ru: "Не удалось открыть почту",
    en: "Couldn't open email",
    kb: "Почта ачылмады",
  },
  "profile.open.link": {
    ru: "Не удалось открыть ссылку",
    en: "Couldn't open the link",
    kb: "Ссылка ачылмады",
  },
  "edit.title": { ru: "Редактирование", en: "Edit profile", kb: "Тюрлендириу" },
  "edit.changePhoto": {
    ru: "Нажмите, чтобы изменить фото профиля",
    en: "Tap to change your profile photo",
    kb: "Профиль суратны тюрлендирир ючюн, басыгъыз",
  },
  "edit.nameHint": {
    ru: "Имя и фамилия меняются только после модерации администрацией",
    en: "Your first and last name can only be changed after review by the administration",
    kb: "Ат бла тукъум джангыз администрация къарагъандан сора тюрленедиле",
  },
  "edit.requestChange": {
    ru: "Запросить изменение",
    en: "Request a change",
    kb: "тюрлендириуню запросить этерге",
  },
  "edit.emailHint": {
    ru: "Смена почты подтверждается письмом на новый адрес",
    en: "An email to the new address will confirm the change",
    kb: "Почта тюрлендириу джангы адресге письмо бла бегитиледи",
  },
  "edit.changeEmail": {
    ru: "Сменить почту",
    en: "Change email",
    kb: "Почтаны тюрлендирирге",
  },
  "edit.changePassword": {
    ru: "Сменить пароль",
    en: "Change password",
    kb: "Паролну тюрлендирирге",
  },
  "edit.ph.telegram": { ru: "Telegram", en: "Telegram", kb: "Telegram" },
  "edit.ph.instagram": { ru: "Instagram", en: "Instagram", kb: "Instagram" },
  "edit.ph.extra": {
    ru: "Дополнительные сведения (портфолио, отзывы, ссылки)",
    en: "Additional details (portfolio, references, links)",
    kb: "Дагъыда сведенияла(портфолио, отзывла, ссылкала)",
  },
  "edit.error.emptyName": {
    ru: "Имя и фамилия не могут быть пустыми",
    en: "First and last name cannot be empty",
    kb: "Ат бла тукъум бош болмазгъа керекдиле",
  },
  "edit.saved.title": {
    ru: "Изменения сохранены",
    en: "Changes saved",
    kb: "Тюрлениуле сакъландыла",
  },
  "edit.saved.text": {
    ru: "Теперь отправьте анкету повторно — при желании добавьте сообщение модератору.",
    en: "Now resubmit your application — you can add a message to the moderator if you wish.",
    kb: "Энди анкетаны джангыдан ийигиз — сюйсегиз, модераторгъа сёз къошугъуз.",
  },
  "edit.error.save": {
    ru: "Не удалось сохранить изменения",
    en: "Couldn't save the changes",
    kb: "Тюрлениуле сакъланмадыла",
  },
  "edit.saving": { ru: "Сохранение...", en: "Saving...", kb: "Сакъланады..." },
  "edit.save": { ru: "Сохранить", en: "Save", kb: "Сакъларгъа" },
  "report.title": { ru: "Жалоба", en: "Report", kb: "Тарыгъыу" },
  "report.targetLabel": {
    ru: "ЖАЛОБА НА УЧАСТНИКА",
    en: "REPORTING MEMBER",
    kb: "АДАМГЪА ТАРЫГЪЫУ",
  },
  "report.description": {
    ru: "Опишите, что произошло, как можно конкретнее: где и когда, какие слова или действия вас задели. Модератору важны подробности — по короткой жалобе он не сможет разобраться.",
    en: "Describe what happened as specifically as you can: where and when, which words or actions hurt you. Details matter to the moderator — a short report won't be enough to sort it out.",
    kb: "Не болгъанын толу джазыгъыз: къайда эмда къачан, къаллай сёзле неда этиуле сизни джарсытдыла. Модераторгъа толу хапар керекди — къысха тарыгъыу бла ол ангылаялмаз.",
  },
  "report.ph": {
    ru: "Например: в переписке оскорбил(а) мою семью",
    en: "For example: insulted my family in a chat",
    kb: "Сёз ючюн: перепискада юйдегиме аман айтды",
  },
  "report.error.empty": {
    ru: "Опишите, что произошло",
    en: "Describe what happened",
    kb: "Не болгъанын джазыгъыз",
  },
  "report.error.send": {
    ru: "Ошибка отправки жалобы",
    en: "Couldn't send the report",
    kb: "Тарыгъыу ийилмеди",
  },
  "report.submit": {
    ru: "Отправить жалобу",
    en: "Send report",
    kb: "Тарыгъыуну иерге",
  },
  "report.success.title": {
    ru: "Жалоба отправлена",
    en: "Report sent",
    kb: "Тарыгъыу ийилди",
  },
  "report.success.text": {
    ru: "Модераторы рассмотрят обращение и сообщат вам о решении. Спасибо, что помогаете беречь сообщество.",
    en: "The moderators will review your report and let you know the outcome. Thank you for helping to protect the community.",
    kb: "Модераторла тарыгъыугъа къарарла эмда оноуну билдирирле. Джамагъатны сакълагъаныгъыз ючюн сау болугъуз.",
  },
  "report.return": { ru: "Вернуться", en: "Go back", kb: "Артха къайтыргъа" },
  "report.privacyNote": {
    ru: "Жалобу видят только модераторы. Участник, на которого вы пожаловались, не узнает, кто её написал.",
    en: "Only moderators can see the report. The member you reported will not know who wrote it.",
    kb: "Тарыгъыуну джангыз модераторла кёредиле. Сиз тарыкъгъан адам аны ким джазгъанын билмез.",
  },
  "chats.title": { ru: "Чаты", en: "Chats", kb: "Чатла" },
  "chats.yesterday": { ru: "Вчера", en: "Yesterday", kb: "Тюнене" },
  "chats.deletedMember": {
    ru: "Удалённый участник",
    en: "Deleted member",
    kb: "Кетерилген адам",
  },
  "chats.noMessagesPreview": {
    ru: "Сообщений пока нет",
    en: "No messages yet",
    kb: "Алкъын письмо джокъду",
  },
  "chats.loadError": {
    ru: "Не удалось загрузить чаты",
    en: "Couldn't load chats",
    kb: "Чатла джюкленмедиле",
  },
  "chats.retry": { ru: "Повторить", en: "Retry", kb: "Джангыдан кёрюрге" },
  "chats.empty.title": {
    ru: "Пока нет чатов",
    en: "No chats yet",
    kb: "Алкъын чат джокъду",
  },
  "chats.empty.text": {
    ru: "Когда вы начнёте диалог с человеком из сообщества, он появится здесь.",
    en: "When you start a conversation with someone from the community, it will appear here.",
    kb: "Джамагъатдан адам бла ушакъ башласагъыз, ол мында чыгъарыкъды.",
  },
  "chat.status.online": { ru: "в сети", en: "online", kb: "сетьдеди" },
  // «Прочитано» под последним своим сообщением (25.12.2026).
  "chat.seen": { ru: "Прочитано", en: "Seen", kb: "Окъулгъанды" },
  "chat.status.seenAt": {
    ru: "был(а) в {ЧЧ:ММ}",
    en: "last seen at {ЧЧ:ММ}",
    kb: "{ЧЧ:ММ} сагъатда болгъанды",
  },
  "chat.status.seenToday": {
    ru: "был(а) сегодня",
    en: "last seen today",
    kb: "бюгюн болгъанды",
  },
  "chat.status.seenYesterday": {
    ru: "был(а) вчера",
    en: "last seen yesterday",
    kb: "тюнене болгъанды",
  },
  "chat.status.seenWeek": {
    ru: "был(а) на неделе",
    en: "last seen this week",
    kb: "бу ыйыкъда болгъанды",
  },
  "chat.status.seenLongAgo": {
    ru: "был(а) давно",
    en: "last seen a while ago",
    kb: "эртде болгъанды",
  },
  "chat.status.unavailable": {
    ru: "диалог недоступен",
    en: "conversation unavailable",
    kb: "ушакъ джабыкъды",
  },
  "chat.status.private": {
    ru: "личный чат",
    en: "private chat",
    kb: "энчи чат",
  },
  "chat.menu.openProfile": {
    ru: "Открыть профиль",
    en: "Open profile",
    kb: "Профильни ачаргъа",
  },
  "chat.menu.clear": {
    ru: "Очистить чат",
    en: "Clear chat",
    kb: "Чатны тазаларгъа",
  },
  "chat.menu.clearConfirm": {
    ru: "Точно очистить? Нажмите ещё раз",
    en: "Clear for sure? Tap again",
    kb: "Кертиси бла тазалайыкъмы? Дагъыда бир кере басыгъыз",
  },
  "chat.empty.hint": {
    ru: "Напишите первое сообщение, чтобы начать диалог",
    en: "Write the first message to start the conversation",
    kb: "Ушакъны башлар ючюн, биринчи письмону джазыгъыз",
  },
  "chat.inputPh": {
    ru: "Введите сообщение…",
    en: "Type a message…",
    kb: "Письмо джазыгъыз…",
  },
  // Веха 87. Карачаевский — от владельца (пока русский).
  "chat.msg.edit": {
    ru: "Изменить",
    en: "Edit",
    kb: null,
  },
  "chat.msg.edited": {
    ru: "изменено",
    en: "edited",
    kb: null,
  },
  "chat.edit.title": {
    ru: "Изменение сообщения",
    en: "Edit message",
    kb: null,
  },
  "chat.edit.late": {
    ru: "Прошло больше 5 минут — сообщение уже нельзя изменить",
    en: "More than 5 minutes have passed — the message can no longer be edited",
    kb: null,
  },
  "chat.msg.deleted": {
    ru: "Сообщение удалено",
    en: "Message deleted",
    kb: "Письмо кетерилгенди",
  },
  "chat.attach.photo": { ru: "Фото", en: "Photo", kb: "Сурат" },
  "chat.attach.doc": { ru: "Документ", en: "Document", kb: "Документ" },
  // Веха 84. Карачаевский — от владельца (пока русский).
  "files.keepNote": {
    ru: "Фото и документы хранятся 90 дней. Важное сохраните себе.",
    en: "Photos and documents are kept for 90 days. Save anything important.",
    kb: null,
  },
  "files.keepNoteAdmin": {
    ru: "Файлы в обращениях хранятся 30 дней. Важное сохраните себе.",
    en: "Files in requests are kept for 30 days. Save anything important.",
    kb: null,
  },
  "files.expired": {
    ru: "Срок хранения файлов истёк ({N})",
    en: "Files have expired ({N})",
    kb: null,
  },
  "chat.attach.photoGone": {
    ru: "Фото недоступно",
    en: "Photo unavailable",
    kb: "Сурат джокъду",
  },
  "chat.attach.file": { ru: "Файл", en: "File", kb: "Файл" },
  "chat.attach.download": { ru: "скачать", en: "download", kb: "джюклерге" },
  "chat.attach.fileGone": {
    ru: "файл недоступен",
    en: "file unavailable",
    kb: "файл джокъду",
  },
  "chat.unit.kb": { ru: "КБ", en: "KB", kb: "КБ" },
  "chat.unit.mb": { ru: "МБ", en: "MB", kb: "МБ" },
  "chat.error.open": {
    ru: "Не удалось открыть чат",
    en: "Couldn't open the chat",
    kb: "Чат ачылмады",
  },
  "chat.error.noPeer": {
    ru: "Не передан собеседник",
    en: "No conversation partner specified",
    kb: "Ушакъ нёгер табылмады",
  },
  "chat.error.noAuth": {
    ru: "Пользователь не авторизован",
    en: "You are not signed in",
    kb: "Кириу этилмегенди",
  },
  "chat.error.attach": {
    ru: "Не удалось отправить вложение",
    en: "Couldn't send the attachment",
    kb: "Файл ийилмеди",
  },
  "chat.error.pickPhoto": {
    ru: "Не удалось открыть выбор фото",
    en: "Couldn't open the photo picker",
    kb: "Сурат сайлау ачылмады",
  },
  "chat.error.pickFile": {
    ru: "Не удалось открыть выбор файла",
    en: "Couldn't open the file picker",
    kb: "Файл сайлау ачылмады",
  },
  "feedback.title": {
    ru: "Обратная связь",
    en: "Contact us",
    kb: "Байламлыкъ",
  },
  "feedback.sent.title": { ru: "Отправлено", en: "Sent", kb: "Ийилди" },
  "feedback.desc.pending": {
    ru: "Напишите администратору — сообщение попадёт к модерации вместе с вашей анкетой.",
    en: "Write to the administrator — your message will reach moderation together with your application.",
    kb: "Администраторгъа джазыгъыз — письмогъуз анкетагъыз бла бирге модерациягъа барлыкъды.",
  },
  "feedback.desc.blocked": {
    ru: "Напишите администрации — модератор свяжется с вами по указанному телефону.",
    en: "Write to the administration — a moderator will contact you at the phone number you provide.",
    kb: "Администрациягъа джазыгъыз — модератор джазылгъан телефон бла сизни табарыкъды.",
  },
  "feedback.desc.openCase": {
    ru: "У вас есть открытое обращение — переписка ниже. Новое сообщение добавится в него же.",
    en: "You have an open request — the conversation is below. A new message will be added to it.",
    kb: "Ачыкъ тилегигиз барды — переписка тюбюндеди. Джангы письмо анга къошуллукъду.",
  },
  "feedback.desc.default": {
    ru: "Напишите администрации — обращение попадёт к модераторам, ответ придёт уведомлением.",
    en: "Write to the administration — your request will reach the moderators, and the reply will arrive as a notification.",
    kb: "Администрациягъа джазыгъыз — тилек модераторлагъа барлыкъды, джууаб уведомление бла келликди.",
  },
  "feedback.ok.pending": {
    ru: "Ваше сообщение передано администратору. Ожидайте ответа — оно появится на экране ожидания.",
    en: "Your message has been passed to the administrator. Wait for the reply — it will appear on the waiting screen.",
    kb: "Письмогъуз администраторгъа берилгенди. Джууабны сакълагъыз — ол сакълау экранда чыгъарыкъды.",
  },
  "feedback.ok.blocked": {
    ru: "Ваше обращение передано администрации. Модератор свяжется с вами по указанному телефону.",
    en: "Your request has been passed to the administration. A moderator will contact you at the phone number you provided.",
    kb: "Тилегигиз администрациягъа берилгенди. Модератор джазылгъан телефон бла сизни табарыкъды.",
  },
  "feedback.ok.default": {
    ru: "Ваше обращение передано администрации. Ответ придёт уведомлением — следите за колокольчиком вверху экрана.",
    en: "Your request has been passed to the administration. The reply will arrive as a notification — watch the bell at the top of the screen.",
    kb: "Тилегигиз администрациягъа берилгенди. Джууаб уведомление бла келликди — экранны башындагъы къонгуроугъа къарагъыз.",
  },
  "feedback.you": { ru: "Вы", en: "You", kb: "Сиз" },
  "feedback.admin": {
    ru: "Администрация",
    en: "Administration",
    kb: "Администрация",
  },
  "feedback.phonePh": {
    ru: "Телефон для связи *",
    en: "Contact phone *",
    kb: "Байламлыкъгъа телефон*",
  },
  "feedback.phoneHint": {
    ru: "По умолчанию подставлен номер из анкеты — его можно изменить",
    en: "Your profile phone number is pre-filled — you can change it",
    kb: "Анкетадан номер кеси салыннганды — аны тюрлендирирге боллукъду",
  },
  "feedback.msgPh.pending": {
    ru: "Ваше сообщение *",
    en: "Your message *",
    kb: "Письмогъуз *",
  },
  "feedback.msgPh.default": {
    ru: "Опишите проблему или вопрос *",
    en: "Describe the problem or question *",
    kb: "Проблеманы неда сорууну джазыгъыз *",
  },
  "feedback.submit": { ru: "Отправить", en: "Send", kb: "Иерге" },
  "feedback.error.fill": {
    ru: "Заполните все поля",
    en: "Fill in all fields",
    kb: "Бары джерлени толтуругъуз",
  },
  "feedback.error.noUser": {
    ru: "Не удалось определить пользователя",
    en: "Couldn't identify the user",
    kb: "Аккаунт табылмады",
  },
  "feedback.error.send": {
    ru: "Не удалось отправить сообщение",
    en: "Couldn't send the message",
    kb: "Письмо ийилмеди",
  },
  "wall.subtitle": {
    ru: "ВОПРОСЫ · ПРЕДЛОЖЕНИЯ",
    en: "QUESTIONS · OFFERS",
    kb: "СОРУУЛА ПРЕДЛОЖЕНИЯЛА",
  },
  "wall.allCategories": {
    ru: "Все категории",
    en: "All categories",
    kb: "Бары категорияла",
  },
  "wall.categoriesCount": {
    ru: "Категории: {N}",
    en: "Categories: {N}",
    kb: "Категорияла: {N}",
  },
  "wall.filterTitle": { ru: "Фильтр", en: "Filter", kb: "Фильтр" },
  "wall.filterHint": {
    ru: "Выберите категории, которые хотите видеть в ленте.",
    en: "Choose the categories you want to see in the feed.",
    kb: "Лентада кёрюрге излеген категорияларыгъызны сайлагъыз.",
  },
  "wall.notifyTitle": {
    ru: "Какие посты мне важны",
    en: "Which posts matter to me",
    kb: "Къайсы постла манга магъаналыдыла",
  },
  "wall.notifyHint": {
    ru: "Выберите категории, по которым будут приходить уведомления.",
    en: "Choose the categories you want to get notifications for.",
    kb: "Уведомлениеле келлик категорияланы сайлагъыз.",
  },
  "wall.notifyOn": {
    ru: "Уведомления о новых постах включены",
    en: "Notifications about new posts are on",
    kb: "Джангы постланы юсюнден уведомлениеле джандырылыбдыла",
  },
  "wall.notifyOff": {
    ru: "Уведомления о новых постах выключены",
    en: "Notifications about new posts are off",
    kb: "Джангы постланы юсюнден уведомлениеле джукълатылыбдыла",
  },
  "wall.notifyOnHint": {
    ru: "Приходят в колокольчик, гаснут при открытии поста.",
    en: "They arrive in the bell and clear when you open the post.",
    kb: "Къонгуроугъа келедиле, пост ачылса, джукъланадыла.",
  },
  "wall.notifyOffHint": {
    ru: "Только точка на вкладке, колокольчик молчит.",
    en: "Only the dot on the tab, the bell stays silent.",
    kb: "Джангыз вкладкада точка, къонгуроу тынгылайды.",
  },
  "wall.repliesAlways": {
    ru: "Ответы и комментарии к вашим постам приходят всегда.",
    en: "Replies and comments to your posts always come through.",
    kb: "Постларыгъызгъа джууабла бла комментарийле хар заманда келедиле.",
  },
  "wall.newIn": {
    ru: "Новое в: {категории}",
    en: "New in: {категории}",
    kb: "Джангы: {категории}",
  },
  "wall.empty.filtered": {
    ru: "По выбранным категориям пока нет постов. Ослабьте фильтр или создайте пост первым.",
    en: "No posts in the selected categories yet. Loosen the filter or be the first to create one.",
    kb: "Сайланнган категориялада алкъын пост джокъду. Фильтрни бошлагъыз неда биринчи постну кесигиз этигиз.",
  },
  "wall.empty.all": {
    ru: "Пока пусто. Создайте первый пост — задайте вопрос сообществу или предложите свою помощь.",
    en: "Nothing here yet. Create the first post — ask the community a question or offer your help.",
    kb: "Алкъын бошду. Биринчи постну этигиз — джамагъатха соруу беригиз неда болушургъа излегенигизни джазыгъыз.",
  },
  "post.member": { ru: "Участник", en: "Member", kb: "Адам" },
  "post.done": { ru: "✓ Завершено", en: "✓ Completed", kb: "✓ Бошалды" },
  "post.archivedNote": {
    ru: "Пост завершён и убран в архив: читать можно, писать нельзя. Фото и документы хранятся в архиве 30 дней.",
    en: "The post is completed and archived: you can read it, but not write. Photos and documents are kept in the archive for 30 days.",
    kb: "Пост бошалгъанды эмда архивге салыннганды: окъургъа боллукъду, джазаргъа болмайды.",
  },
  "post.blockedOwn": {
    ru: "Пост заблокирован модерацией и виден только вам.",
    en: "The post has been blocked by moderation and is visible only to you.",
    kb: "Пост модерация бла блок этилгенди эмда джангыз сизге кёрюнеди.",
  },
  "post.blockedReason": {
    ru: "Причина: {текст}",
    en: "Reason: {текст}",
    kb: "Себеб",
  },
  "post.attachExpired": {
    ru: "Срок хранения вложений истёк ({N}). Файлы хранятся 90 дней, в архиве — 30.",
    en: "The attachments have expired ({N}). Files are kept for 90 days, or 30 days in the archive.",
    kb: "Файлланы сакълау заманы бошалды ({N}) — файлла 90 кюн сакъланадыла.",
  },
  "post.hiddenTitle": {
    ru: "Скрытый материал",
    en: "Hidden material",
    kb: "Джашырылгъан материал",
  },
  "post.hiddenNote": {
    ru: "В посте есть скрытый материал — он доступен только подтверждённым специалистам категории «{категория}».",
    en: "This post contains hidden material — it is available only to verified specialists in the {категория} category.",
    kb: "Постда джашырылгъан материал барды — ол джангыз «{категория}» категорияны бегитилген усталарына ачыкъды.",
  },
  "post.finishArchive": {
    ru: "Завершить и убрать в архив",
    en: "Complete and archive",
    kb: "Бошаб, архивге салыргъа",
  },
  "post.unarchive": {
    ru: "Вернуть из архива",
    en: "Restore from the archive",
    kb: "Архивден къайтарыргъа",
  },
  "post.finishConfirm": {
    ru: "Точно завершить? Нажмите ещё раз",
    en: "Complete for sure? Tap again",
    kb: "Кертиси бла бошайыкъмы? Дагъыда бир кере басыгъыз",
  },
  "post.unarchiveConfirm": {
    ru: "Точно вернуть? Нажмите ещё раз",
    en: "Restore for sure? Tap again",
    kb: "Кертиси бла къайтарайыкъмы? Дагъыда бир кере басыгъыз",
  },
  "post.toArchive": {
    ru: "Убрать в архив",
    en: "Move to the archive",
    kb: "Архивге салыргъа",
  },
  "post.delete": {
    ru: "Удалить пост",
    en: "Delete post",
    kb: "Постну кетерирге",
  },
  "post.deleteConfirm": {
    ru: "Точно удалить насовсем? Нажмите ещё раз",
    en: "Delete forever? Tap again",
    kb: "Кертиси бла чырт къайтырмазча кетерейикми?Дагъыда бир кере басыгъыз.",
  },
  "post.deleteNote": {
    ru: "Удалить — значит стереть насовсем вместе с комментариями, в архив такой пост не попадает. Хотите сохранить пост читаемым — выберите «Убрать в архив».",
    en: 'Deleting erases the post forever together with its comments — it does not go to the archive. To keep the post readable, choose "Move to the archive".',
    kb: "Кетериу — комментарийле бла бирге чыртда къайтармазча кетериудю, аллай пост архивге тюшмейди. Постну окъулурча болургъа сюе эсегиз — «Архивге салыргъа» сайлагъыз.",
  },
  "post.report": {
    ru: "Пожаловаться на пост",
    en: "Report post",
    kb: "Постха тарыгъыргъа",
  },
  "post.reportPh": {
    ru: "Что не так с этим постом?",
    en: "What's wrong with this post?",
    kb: "Бу постда не терсди?",
  },
  // 21.12: жалоба на комментарий стены.
  "post.reportComment": {
    ru: "Пожаловаться",
    en: "Report",
    kb: "Тарыгъыргъа",
  },
  "post.reportCommentPh": {
    ru: "Что не так с этим комментарием?",
    en: "What's wrong with this comment?",
    kb: "Бу комментарийде не терсди?",
  },
  "post.reportNote": {
    ru: "Жалобу увидят модераторы. Автору о ней не сообщается.",
    en: "The moderators will see the report. The author is not informed.",
    kb: "Тарыгъыуну модераторла кёрлюкдюле. Авторгъа айтылмайды.",
  },
  "post.comments": { ru: "Обсуждение", en: "Discussion", kb: "Ушакъ" },
  "post.hiddenTag": {
    ru: "скрытое",
    en: "hidden",
    kb: "Джашырылгъан материал",
  },
  "post.commentsHiddenNote": {
    ru: "Обсуждение под этим постом доступно только автору и подтверждённым специалистам категории «{категория}».",
    en: "The discussion under this post is available only to the author and verified specialists in the {категория} category.",
    kb: "Бу постну тюбюндеги ушакъ джангыз авторгъа эмда «{категория}» категорияны бегитилген усталарына ачыкъды.",
  },
  "post.noComments": {
    ru: "Пока никто не написал. Будьте первым!",
    en: "No one has written yet. Be the first!",
    kb: "Алкъын киши джазмагъанды. Биринчи болугъуз!",
  },
  "post.noCommentsArchived": {
    ru: "Обсуждения не было.",
    en: "There was no discussion.",
    kb: "Ушакъ болмагъанды.",
  },
  "post.reply": { ru: "Ответить", en: "Reply", kb: "Джууаб берирге" },
  "post.deleteComment": { ru: "Удалить", en: "Delete", kb: "Кетерирге" },
  "post.deleteCommentConfirm": {
    ru: "Точно удалить?",
    en: "Delete for sure?",
    kb: "Кертиси бла кетерейикми?",
  },
  "post.replyTo": {
    ru: "Ответ для {имя}: {текст}",
    en: "Replying to {имя}: {текст}",
    kb: "{имя}-гъа джууаб: {текст}",
  },
  "post.replyPh": { ru: "Ваш ответ…", en: "Your reply…", kb: "Джууабыгъыз…" },
  "post.commentPh": {
    ru: "Написать комментарий…",
    en: "Write a comment…",
    kb: "Комментарий джазыгъыз…",
  },
  "post.error.notFound": {
    ru: "Пост не найден",
    en: "Post not found",
    kb: "Пост табылмады",
  },
  "post.error.unavailable": {
    ru: "Пост не найден или недоступен",
    en: "The post was not found or is unavailable",
    kb: "Пост табылмады неда джабыкъды",
  },
  "post.error.report": {
    ru: "Не удалось отправить жалобу.",
    en: "Couldn't send the report.",
    kb: "Тарыгъыу ийилмеди.",
  },
  "post.error.action": {
    ru: "Не удалось выполнить действие.",
    en: "Couldn't complete the action.",
    kb: "Иш этилмеди.",
  },
  "post.error.sendComment": {
    ru: "Не удалось отправить. Попробуйте ещё раз.",
    en: "Couldn't send. Please try again.",
    kb: "Ийилмеди. Дагъыда бир кере кёрюгюз.",
  },
  "post.error.deleteComment": {
    ru: "Не удалось удалить комментарий.",
    en: "Couldn't delete the comment.",
    kb: "Комментарий кетерилмеди.",
  },
  "post.error.status": {
    ru: "Не удалось изменить статус поста.",
    en: "Couldn't change the post status.",
    kb: "Постну статусу тюрленмеди.",
  },
  "newPost.title": { ru: "Новый пост", en: "New post", kb: "Джангы пост" },
  "newPost.whatIsIt": {
    ru: "Что это? *",
    en: "What is it? *",
    kb: "Бу неди? *",
  },
  "newPost.type.question": { ru: "Вопрос", en: "Question", kb: "Соруу" },
  "newPost.type.questionHint": {
    ru: "Прошу совета или помощи",
    en: "Asking for advice or help",
    kb: "Оноу неда болушлукъ тилейме",
  },
  "newPost.type.offer": { ru: "Предложение", en: "Offer", kb: "Теджеу" },
  "newPost.type.offerHint": {
    ru: "Готов(а) помочь или поделиться",
    en: "Ready to help or share",
    kb: "Болушургъа неда юлеширге хазырма",
  },
  "newPost.category": {
    ru: "Категория *",
    en: "Category *",
    kb: "Категория *",
  },
  "newPost.text": {
    ru: "Текст поста *",
    en: "Post text *",
    kb: "Постну тексти *",
  },
  "newPost.textPh": {
    ru: "Опишите вопрос или предложение…",
    en: "Describe your question or offer…",
    kb: "Соруугъузну неда теджеуюгюзню джазыгъыз…",
  },
  "newPost.photosPublic": {
    ru: "Фото (видны всем)",
    en: "Photos (visible to everyone)",
    kb: "Суратла (барына кёрюнедиле)",
  },
  "newPost.filesPublic": {
    ru: "Файлы (видны всем)",
    en: "Files (visible to everyone)",
    kb: "Файлла (барына кёрюнедиле)",
  },
  "newPost.addFile": {
    ru: "Добавить файл",
    en: "Add a file",
    kb: "Файл къошаргъа",
  },
  "newPost.upToMb": {
    ru: "до {N} МБ",
    en: "up to {N} MB",
    kb: "{N} МБ-гъа дери",
  },
  "newPost.photosLabel": { ru: "Фото", en: "Photos", kb: "Суратла" },
  "newPost.filesLabel": { ru: "Файлы", en: "Files", kb: "Файлла" },
  "newPost.where.hidden": {
    ru: "В скрытом блоке",
    en: "Hidden section",
    kb: "Джашырылгъан блокда",
  },
  "newPost.where.files": { ru: "Файлов", en: "Files", kb: "Файлла" },
  "newPost.addHidden": {
    ru: "Добавить скрытый блок",
    en: "Add a hidden section",
    kb: "Джашырылгъан блок къошаргъа",
  },
  "newPost.hiddenNote": {
    ru: "Этот блок увидят только вы, модераторы и подтверждённые специалисты категории «{категория}». Сюда можно поместить личные данные, документы и снимки.",
    en: "Only you, the moderators, and verified specialists in the {категория} category will see this section. You can place personal data, documents, and images here.",
    kb: "Бу блокну джангыз сиз, модераторла эмда «{категория}» категорияны бегитилген усталары кёрлюкдюле. Мында энчи билгилени, документлени эмда суратланы салыргъа боллукъду.",
  },
  "newPost.hiddenComments": {
    ru: "Комментарии под постом тоже будут скрыты: видеть текст блока и участвовать в обсуждении смогут только вы и подтверждённые специалисты категории «{категория}».",
    en: "The comments under the post will also be hidden: only you and verified specialists in the {категория} category will be able to see the section text and take part in the discussion.",
    kb: "Постну тюбюндеги комментарийле да джашырыллыкъдыла: блокну текстин кёрюрге эмда ушакъгъа къошулургъа джангыз сиз эмда «{категория}» категорияны бегитилген усталары боллукъдула.",
  },
  "newPost.hiddenTextPh": {
    ru: "Скрытый текст (не обязательно)…",
    en: "Hidden text (optional)…",
    kb: "Джашырылгъан текст(борчлу тюлдю)",
  },
  "newPost.hiddenEmpty": {
    ru: "Скрытый блок пуст: добавьте в него текст, фото или файл — либо снимите галочку «Добавить скрытый блок»",
    en: 'The hidden section is empty: add text, a photo, or a file — or uncheck "Add a hidden section"',
    kb: "Джашырылгъан блок бошду: анга текст, сурат неда файл къошугъуз — неда «Джашырылгъан блок къошаргъа» деген белгини алыгъыз",
  },
  "newPost.publish": { ru: "Опубликовать", en: "Publish", kb: "Басмаларгъа" },
  "newPost.limit.photos": {
    ru: "{где} — не больше {N} фото",
    en: "{где} — no more than {N} photos",
    kb: "{где} — {N} суратдан кёб болмазгъа керекди",
  },
  "newPost.limit.photosAdded": {
    ru: "Добавлено {X} из {Y}: не больше {N} фото в блоке",
    en: "Added {X} of {Y}: no more than {N} photos per section",
    kb: "{Y}-дан {X} къошулду: блокда {N} суратдан кёб болмазгъа керекди",
  },
  "newPost.limit.files": {
    ru: "{где} — не больше {N}",
    en: "{где} — no more than {N}",
    kb: "{где} — {N}-дан кёб болмазгъа керекди",
  },
  "newPost.limit.fileBig": {
    ru: "Пропущено {X}: файл больше {N} МБ",
    en: "Skipped {X}: the file is larger than {N} MB",
    kb: "{X} къалдырылды: файл {N} МБ-дан уллуду",
  },
  "newPost.limit.filesMany": {
    ru: "Пропущено {X}: не больше {N} файлов в блоке",
    en: "Skipped {X}: no more than {N} files per section",
    kb: "{X} къалдырылды: блокда {N} файлдан кёб болмазгъа керекди",
  },
  "newPost.error.addPhoto": {
    ru: "Не удалось добавить фото, попробуйте ещё раз",
    en: "Couldn't add the photo, please try again",
    kb: "Сурат къошулмады, дагъыда бир кере кёрюгюз",
  },
  "newPost.error.addFile": {
    ru: "Не удалось добавить файл, попробуйте ещё раз",
    en: "Couldn't add the file, please try again",
    kb: "Файл къошулмады, дагъыда бир кере кёрюгюз",
  },
  "newPost.error.publish": {
    ru: "Не удалось опубликовать пост",
    en: "Couldn't publish the post",
    kb: "Пост басмаланмады",
  },
  "archive.title": { ru: "Архив", en: "Archive", kb: "Архив" },
  "archive.searchPh": {
    ru: "Поиск по завершённым постам…",
    en: "Search completed posts…",
    kb: "Бошалгъан постлада излеу…",
  },
  "archive.resetCats": {
    ru: "Сбросить категории",
    en: "Reset categories",
    kb: "Категорияланы алыргъа",
  },
  "archive.found": { ru: "Найдено: {N}", en: "Found: {N}", kb: "Табылды: {N}" },
  "archive.hint": {
    ru: "Завершённые посты. Ищите по словам — опечатки не помеха.",
    en: "Completed posts. Search by words — typos are not a problem.",
    kb: "Бошалгъан постла. Сёзле бла излегиз — басма халатла чырмау тюлдюле.",
  },
  "archive.empty.search": {
    ru: "Ничего не нашлось. Попробуйте другое слово.",
    en: "Nothing found. Try another word.",
    kb: "Джукъ табылмады. Башха сёз бла кёрюгюз.",
  },
  "archive.empty.filtered": {
    ru: "В этих категориях завершённых постов пока нет.",
    en: "No completed posts in these categories yet.",
    kb: "Бу категориялада бошалгъан постла алкъын джокъдула.",
  },
  "archive.empty.all": {
    ru: "Архив пока пуст — завершённые посты появятся здесь.",
    en: "The archive is empty for now — completed posts will appear here.",
    kb: "Архив алкъын бошду — бошалгъан постла мында чыгъарыкъдыла.",
  },
  "archive.error": {
    ru: "Не удалось загрузить архив. Попробуйте ещё раз.",
    en: "Couldn't load the archive. Please try again.",
    kb: "Архив джюкленмеди. Дагъыда бир кере кёрюгюз.",
  },
  "a11y.wallNotify": {
    ru: "Настройки уведомлений Стены",
    en: "Wall notification settings",
    kb: "Стенаны уведомлениелерини настройкалары",
  },
  "a11y.wallArchive": {
    ru: "Архив Стены",
    en: "Wall archive",
    kb: "Стенаны архиви",
  },
  "a11y.categories": { ru: "Категории", en: "Categories", kb: "Категорияла" },
  "a11y.postMenu": { ru: "Меню поста", en: "Post menu", kb: "Постну менюсю" },
  "cab.badge.founder": { ru: "ОСНОВАТЕЛЬ", en: "FOUNDER", kb: "КЪУРАГЪАН" },
  "cab.badge.moderator": { ru: "МОДЕРАТОР", en: "MODERATOR", kb: "МОДЕРАТОР" },
  "cab.editProfile": {
    ru: "Редактировать профиль",
    en: "Edit profile",
    kb: "Профильни тюрлендирирге",
  },
  "cab.menu.about": {
    ru: "О проекте и поддержка",
    en: "About & support",
    kb: "Проектни юсюнден эмда болушлукъ",
  },
  "cab.menu.myPosts": { ru: "Мои посты", en: "My posts", kb: "Мени постларым" },
  "cab.menu.myInvites": {
    ru: "Мои инвайты",
    en: "My invites",
    kb: "Мени чакъырыуларым",
  },
  "cab.menu.settings": { ru: "Настройки", en: "Settings", kb: "Настройкала" },
  "cab.menu.terms": {
    ru: "Пользовательское соглашение",
    en: "Terms of Use",
    kb: null,
  },
  "cab.menu.privacy": {
    ru: "Политика конфиденциальности",
    en: "Privacy Policy",
    kb: null,
  },
  "cab.logout.confirm": {
    ru: "Нажмите ещё раз, чтобы выйти",
    en: "Tap again to log out",
    kb: "Чыгъар ючюн, дагъыда бир кере басыгъыз",
  },
  "cab.logout.doing": {
    ru: "Выходим...",
    en: "Logging out...",
    kb: "Чыгъабыз...",
  },
  "cab.myData": { ru: "МОИ ДАННЫЕ", en: "MY DETAILS", kb: "МЕНИ ДАННЫЙЛЕРИМ" },
  "cab.h.category": {
    ru: "СФЕРА ДЕЯТЕЛЬНОСТИ",
    en: "FIELD OF WORK",
    kb: "ДЖУМУШ",
  },
  "cab.h.bio": {
    ru: "ЧЕМ МОГУ БЫТЬ ПОЛЕЗЕН СООБЩЕСТВУ",
    en: "HOW I CAN HELP THE COMMUNITY",
    kb: "НЕ БЛА БОЛУШАЛЛЫКЪМА",
  },
  "cab.copy.category": {
    ru: "Сфера деятельности",
    en: "Field of work",
    kb: "Джумуш",
  },
  "cab.copy.done": {
    ru: "{label} скопирован(о)",
    en: "{label} copied",
    kb: "{label} копия этилди",
  },
  "cab.copy.fail": {
    ru: "Не удалось скопировать",
    en: "Couldn't copy",
    kb: "Копия этилмеди",
  },
  "cab.phoneShown": {
    ru: "Номер отображается в профиле.",
    en: "Your number is visible in the profile.",
    kb: "Номер профильде кёрюнеди.",
  },
  "cab.phoneHidden": {
    ru: "Номер скрыт от пользователей и доступен только администрации.",
    en: "Your number is hidden from members and available only to the administration.",
    kb: "Номер адамладан джашырылгъанды эмда джангыз администрациягъа ачыкъды.",
  },
  "cab.notFoundHint": {
    ru: "Войдите в аккаунт или зарегистрируйтесь заново.",
    en: "Sign in or register again.",
    kb: "Аккаунтха киригиз неда джангыдан джазылыгъыз.",
  },
  "cab.toHome": {
    ru: "На главный экран",
    en: "To the home screen",
    kb: "Баш экраннга",
  },
  "qual.confirmed": {
    ru: "Квалификация подтверждена — вам доступны скрытые материалы Стены помощи",
    en: "Your qualification is verified — the hidden materials of the Help Wall are available to you",
    kb: "Квалификация бегитилгенди — сизге Болушлукъ стенаны джашырылгъан материаллары ачыкъдыла",
  },
  "qual.hint": {
    ru: "Скрытые материалы Стены помощи в категории «{категория}» доступны подтверждённым специалистам.",
    en: "The hidden materials of the Help Wall in the {категория} category are available to verified specialists.",
    kb: "Болушлукъ стенаны «{категория}» категориядагъы джашырылгъан материаллары бегитилген усталагъа ачыкъдыла.",
  },
  "qual.request": {
    ru: "Запросить подтверждение квалификации",
    en: "Request qualification verification",
    kb: "Квалификация бегитиуню тилерге",
  },
  "qual.sending": { ru: "Отправляем…", en: "Sending…", kb: "Иебиз…" },
  "qual.sent": {
    ru: "Запрос отправлен — ответ придёт в колокольчик",
    en: "Request sent — the reply will arrive in the bell",
    kb: "Тилек ийилди — джууаб къонгуроугъа келликди",
  },
  "qual.error": {
    ru: "Не удалось отправить запрос. Попробуйте позже.",
    en: "Couldn't send the request. Please try later.",
    kb: "Тилек ийилмеди. Кечирек кёрюгюз.",
  },
  "set.title": { ru: "Настройки", en: "Settings", kb: "Настройкала" },
  "set.block.language": { ru: "ЯЗЫК", en: "LANGUAGE", kb: "ТИЛ" },
  "set.block.login": {
    ru: "ВХОД И СВЯЗЬ",
    en: "SIGN-IN & CONTACTS",
    kb: "КИРИУ ЭМДА БАЙЛАМЛЫКЪ",
  },
  "set.changeName": {
    ru: "Изменить имя или фамилию",
    en: "Change first or last name",
    kb: "Атны неда тукъумну тюрлендирирге",
  },
  "set.changeNameHint": {
    ru: "Через заявку модератору",
    en: "Via a request to a moderator",
    kb: "Модераторгъа заявкадан",
  },
  "set.block.help": { ru: "ПОМОЩЬ", en: "HELP", kb: "БОЛУШЛУКЪ" },
  "set.block.account": { ru: "АККАУНТ", en: "ACCOUNT", kb: "АККАУНТ" },
  "set.delete": {
    ru: "Удалить профиль",
    en: "Delete profile",
    kb: "Профильни кетерирге",
  },
  "set.deleteConfirm": {
    ru: "Нажмите ещё раз, чтобы удалить",
    en: "Tap again to delete",
    kb: "Кетерир ючюн, дагъыда бир кере басыгъыз",
  },
  "set.deleteHint": {
    ru: "Профиль скроется из сообщества. Отменить нельзя.",
    en: "Your profile will be hidden from the community. This cannot be undone.",
    kb: "Профиль джамагъатдан джашырылыр. Артха къайтарыргъа болмайды.",
  },
  "set.dontDelete": { ru: "Не удалять", en: "Don't delete", kb: "Кетермезге" },
  "set.deleteError": {
    ru: "Не удалось удалить профиль",
    en: "Couldn't delete the profile",
    kb: "Профиль кетерилмеди",
  },
  // Тема (27.12.2026). Карачаевский — от владельца.
  "set.block.theme": {
    ru: "ТЕМА",
    en: "THEME",
    kb: null,
  },
  "set.theme.light": {
    ru: "Светлая",
    en: "Light",
    kb: null,
  },
  "set.theme.green": {
    ru: "Тёмно-зелёная",
    en: "Dark green",
    kb: null,
  },
  "set.theme.black": {
    ru: "Чёрная",
    en: "Black",
    kb: null,
  },
  "set.theme.system": {
    ru: "Как в телефоне",
    en: "Same as phone",
    kb: null,
  },
  "set.theme.restart": {
    ru: "Чтобы тема изменилась, закройте приложение и откройте снова",
    en: "Close and reopen the app to apply the theme",
    kb: null,
  },
  // Истории о Поиске и Стене (28.12.2026). Карачаевский — от владельца.
  "guide.next": {
    ru: "Далее",
    en: "Next",
    kb: null,
  },
  "guide.ok": {
    ru: "Понятно",
    en: "Got it",
    kb: null,
  },
  "guide.close": {
    ru: "Закрыть",
    en: "Close",
    kb: null,
  },
  "guide.index.section": {
    ru: "Как искать людей",
    en: "How to find people",
    kb: null,
  },
  "guide.help.section": {
    ru: "Как работает Стена помощи",
    en: "How the Help Wall works",
    kb: null,
  },
  "guide.job.title": {
    ru: "Ищите по профессии",
    en: "Search by profession",
    kb: null,
  },
  "guide.job.text": {
    ru: "Напишите, кто вам нужен и где: «стоматолог Москва» или «юрист Нальчик». Мы покажем тех, кто живёт или бывает в этом городе.",
    en: "Type who you need and where: “dentist Moscow” or “lawyer Nalchik”. We’ll show people who live or spend time in that city.",
    kb: null,
  },
  "guide.work.title": {
    ru: "Нужен свой человек?",
    en: "Need someone on the inside?",
    kb: null,
  },
  "guide.work.text": {
    ru: "В больнице, университете, банке или любой другой организации. Напишите название, к примеру «ГКБ 5 хирург» или «РУДН Москва», и свой человек найдётся.",
    en: "In a hospital, a university, a bank or any other organisation. Type its name, for example “hospital 5 surgeon” or “RUDN Moscow”, and you’ll find someone of ours.",
    kb: null,
  },
  "guide.me.title": {
    ru: "Пусть найдут и вас",
    en: "Let others find you too",
    kb: null,
  },
  "guide.me.text": {
    ru: "Поиск видит то, что написано в анкете. Укажите профессию, города, где вы бываете, и место работы. Возможно, в вашей помощи сейчас нуждаются.",
    en: "Search sees what is written in your profile. Add your profession, the cities where you can be found and your workplace. Someone may need your help right now.",
    kb: null,
  },
  "guide.ask.title": {
    ru: "Спросите или помогите",
    en: "Ask or offer help",
    kb: null,
  },
  "guide.ask.text": {
    ru: "Нажмите на плюс и выберите: у вас вопрос или вы сами готовы помочь. Напишите обычными словами, как написали бы другу.",
    en: "Tap the plus and choose: you have a question, or you can help. Write in plain words, the way you would write to a friend.",
    kb: null,
  },
  "guide.category.title": {
    ru: "Выберите, о чём пост",
    en: "Choose the topic",
    kb: null,
  },
  "guide.category.text": {
    ru: "По категории вопрос быстрее попадёт к тем, кто в нём разбирается: участникам, которые следят за этой темой, придёт уведомление.",
    en: "The category helps your question reach those who know the subject: members who follow this topic will be notified.",
    kb: null,
  },
  "guide.hidden.title": {
    ru: "Личное спрячьте от всех",
    en: "Keep private things private",
    kb: null,
  },
  "guide.hidden.text": {
    ru: "В вопросах по медицине и праву есть скрытый блок для диагноза, снимков и документов. Он откроется врачам или юристам, чью квалификацию мы подтвердили. Обсуждение тоже закрыто от посторонних глаз.",
    en: "Medical and legal questions have a hidden section. Put a diagnosis, scans or documents there: they open to doctors or lawyers whose qualification we have verified. The discussion under such a post is closed to outsiders too.",
    kb: null,
  },
  "guide.done.title": {
    ru: "Вопрос решён?",
    en: "Question solved?",
    kb: null,
  },
  "guide.done.text": {
    ru: "Если вам помогли, обязательно завершите пост. Так все увидят, что ответ найден, а внимание достанется тем, кому помощь ещё нужна.",
    en: "If you got help, please be sure to close the post. Everyone will see the answer has been found, and attention will go to those who still need help.",
    kb: null,
  },
  "guide.pic.q1": {
    ru: "стоматолог Москва",
    en: "dentist Moscow",
    kb: null,
  },
  "guide.pic.q2": {
    ru: "ГКБ 5 хирург",
    en: "hospital 5 surgeon",
    kb: null,
  },
  "guide.pic.p1": {
    ru: "Марьям",
    en: "Maryam",
    kb: null,
  },
  "guide.pic.p1Job": {
    ru: "Стоматолог · Москва",
    en: "Dentist · Moscow",
    kb: null,
  },
  "guide.pic.p1Job1": {
    ru: "Стоматолог",
    en: "Dentist",
    kb: null,
  },
  "guide.pic.p2": {
    ru: "Аслан",
    en: "Aslan",
    kb: null,
  },
  "guide.pic.p2Job": {
    ru: "Хирург · Москва",
    en: "Surgeon · Moscow",
    kb: null,
  },
  "guide.pic.p2Org": {
    ru: "ГКБ №5",
    en: "City Hospital No. 5",
    kb: null,
  },
  "guide.pic.form": {
    ru: "Ваша анкета",
    en: "Your profile",
    kb: null,
  },
  "guide.pic.formJob": {
    ru: "Профессия",
    en: "Profession",
    kb: null,
  },
  "guide.pic.formCity": {
    ru: "Где можно меня найти?",
    en: "Where can I be found?",
    kb: null,
  },
  "guide.pic.formCities": {
    ru: "Москва, Черкесск",
    en: "Moscow, Cherkessk",
    kb: null,
  },
  "guide.pic.formWork": {
    ru: "Место работы",
    en: "Workplace",
    kb: null,
  },
  "guide.pic.formOrg": {
    ru: "Клиника «Пример»",
    en: "Example Clinic",
    kb: null,
  },
  "guide.pic.screenForm": {
    ru: "Минги-Тау",
    en: "Mingi-Tau",
    kb: null,
  },
  "guide.pic.screenWall": {
    ru: "Стена помощи",
    en: "Help Wall",
    kb: null,
  },
  "guide.pic.finish": {
    ru: "Завершить пост",
    en: "Close the post",
    kb: null,
  },
  "guide.pic.ask": {
    ru: "Салам! Подскажите, пожалуйста, есть ли у кого знакомый хороший проверенный ангиохирург, кто может помочь в оформлении квоты для ребёнка? Город Краснодар",
    en: "Salam! Does anyone know a good, trusted vascular surgeon who could help arrange state-funded treatment for a child? We are in Krasnodar",
    kb: null,
  },
  "guide.pic.solved": {
    ru: "Салам! Подскажите проверенную няню в Ростове-на-Дону, желательно из наших. Очень нужно!",
    en: "Salam! Can you recommend a trusted nanny in Rostov-on-Don, ideally one of ours? We really need one!",
    kb: null,
  },
  "guide.pic.category": {
    ru: "Категория",
    en: "Category",
    kb: null,
  },
  "guide.pic.topic1": {
    ru: "Медицина",
    en: "Medicine",
    kb: null,
  },
  "guide.pic.topic2": {
    ru: "Юриспруденция",
    en: "Law",
    kb: null,
  },
  "guide.pic.topic3": {
    ru: "Образование",
    en: "Education",
    kb: null,
  },
  "guide.pic.topic4": {
    ru: "Дом и быт",
    en: "Home",
    kb: null,
  },
  "guide.pic.hidden": {
    ru: "Скрытый блок",
    en: "Hidden section",
    kb: null,
  },
  "guide.pic.hiddenNote": {
    ru: "Закрыто от посторонних",
    en: "Closed to outsiders",
    kb: null,
  },
  "guide.pic.hiddenText": {
    ru: "Заключение и снимок прикладываю",
    en: "Attaching the report and the scan",
    kb: null,
  },
  "set.block.guides": {
    ru: "ПОДСКАЗКИ",
    en: "TIPS",
    kb: null,
  },
  "set.guides.label": {
    ru: "Показать подсказки снова",
    en: "Show the tips again",
    kb: null,
  },
  "set.guides.hint": {
    ru: "Как работают Поиск и Стена помощи",
    en: "How Search and the Help Wall work",
    kb: null,
  },
  "set.guides.done": {
    ru: "Готово: откройте Поиск или Стену",
    en: "Done: open Search or the Wall",
    kb: null,
  },
  // Эффект голограммы (27.12.2026). Карачаевский — от владельца.
  "set.block.holo": {
    ru: "ЭФФЕКТ ГОЛОГРАММЫ",
    en: "HOLOGRAM EFFECT",
    kb: null,
  },
  "set.holo.tilt": {
    ru: "Линии переливаются при наклоне",
    en: "Lines shimmer when you tilt the phone",
    kb: null,
  },
  // Размер интерфейса (27.12.2026). Карачаевский — от владельца.
  "set.block.size": {
    ru: "РАЗМЕР ТЕКСТА И КНОПОК",
    en: "TEXT AND BUTTON SIZE",
    kb: null,
  },
  "set.size.normal": {
    ru: "Обычный",
    en: "Normal",
    kb: null,
  },
  "set.size.large": {
    ru: "Крупный",
    en: "Large",
    kb: null,
  },
  "set.size.restart": {
    ru: "Чтобы размер изменился, закройте приложение и откройте снова",
    en: "Close and reopen the app to apply the size",
    kb: null,
  },
  "set.block.push": {
    ru: "ПУШ-УВЕДОМЛЕНИЯ",
    en: "PUSH NOTIFICATIONS",
    kb: "ПУШ-УВЕДОМЛЕНИЕЛЕ",
  },
  "set.push.label": {
    ru: "Пуш-уведомления",
    en: "Push notifications",
    kb: "Пуш-уведомлениеле",
  },
  "set.push.on": {
    ru: "Включены на этом телефоне или компьютере",
    en: "On for this phone or computer",
    kb: "Бу телефонда неда компьютерде джандырылыбдыла",
  },
  "set.push.off": {
    ru: "Нажмите, чтобы включить. Уведомления будут приходить, даже когда сайт закрыт",
    en: "Tap to turn on. Notifications will arrive even when the site is closed",
    kb: "Джандырыр ючюн басыгъыз. Сайт джабыкъ болса да, уведомлениеле келликдиле",
  },
  "set.push.denied": {
    ru: "Запрещены в настройках браузера. Разрешите сайту уведомления и нажмите ещё раз",
    en: "Blocked in the browser settings. Allow notifications for this site and tap again",
    kb: "Браузерни настройкаларында тыйылыбдыла. Сайтха уведомлениелеге эркинлик беригиз эмда дагъыда бир кере басыгъыз",
  },
  "set.push.needsInstall": {
    ru: "На iPhone сначала добавьте сайт на экран «Домой» («Поделиться» → «На экран „Домой“») и включите пуши уже там",
    en: "On iPhone, first add the site to the Home Screen (Share → Add to Home Screen), then turn pushes on there",
    kb: "iPhone-да алгъа сайтны «Домой» экраннга къошугъуз («Поделиться» → «На экран „Домой“»), пушланы уа анда джандырыгъыз",
  },
  "set.push.unsupported": {
    ru: "Этот браузер не поддерживает пуш-уведомления",
    en: "This browser doesn't support push notifications",
    kb: "Бу браузер пуш-уведомлениелени тутмайды",
  },
  "set.push.error": {
    ru: "Не удалось включить пуш-уведомления. Попробуйте ещё раз",
    en: "Couldn't turn on push notifications. Please try again",
    kb: "Пуш-уведомлениеле джандырылмадыла. Джангыдан кёрюгюз",
  },
  "mail.title": {
    ru: "Смена почты",
    en: "Change email",
    kb: "Почта тюрлендириу",
  },
  "mail.desc": {
    // 22.12: смена почты — нашим кодом (как при регистрации). kb: null —
    // русский, пока владелец не даст перевод новых строк.
    ru: "Укажите новую электронную почту — мы пришлём на неё код подтверждения.",
    en: "Enter your new email address — we will send a confirmation code to it.",
    kb: null,
  },
  "mail.ph": {
    ru: "Новая электронная почта",
    en: "New email",
    kb: "Джангы электронная почта",
  },
  "mail.getCode": {
    ru: "Получить код",
    en: "Get code",
    kb: null,
  },
  "mail.codeSent": {
    ru: "Код отправлен на {почта}. Проверьте почту, в том числе папку «Спам».",
    en: "The code has been sent to {почта}. Check your inbox, including the spam folder.",
    kb: null,
  },
  "mail.codePh": {
    ru: "Код из письма",
    en: "Code from the email",
    kb: null,
  },
  "mail.confirm": {
    ru: "Подтвердить",
    en: "Confirm",
    kb: null,
  },
  "mail.otherEmail": {
    ru: "Указать другую почту",
    en: "Use a different email",
    kb: null,
  },
  "mail.error.empty": {
    ru: "Введите новую почту",
    en: "Enter the new email",
    kb: "Джангы почтаны джазыгъыз",
  },
  "mail.error.invalid": {
    ru: "Введите корректную почту.",
    en: "Enter a valid email address.",
    kb: "Почтаны тюз джазыгъыз.",
  },
  "mail.success": {
    ru: "Готово! Почта изменена. Теперь входите с новым адресом.",
    en: "Done! Your email has been changed. Sign in with the new address from now on.",
    kb: null,
  },
  "mail.error.taken": {
    ru: "Пользователь с такой электронной почтой уже зарегистрирован.",
    en: "A user with this email address is already registered.",
    kb: "Бу почта бла адам джазылыб турады.",
  },
  "mail.error.rate": {
    ru: "Слишком много попыток. Попробуйте немного позже.",
    en: "Too many attempts. Please try a little later.",
    kb: "Кёб кере кёрюлдю. Бир кесекден кёрюгюз.",
  },
  "mail.error.same": {
    ru: "Вы указали текущую электронную почту.",
    en: "You entered your current email address.",
    kb: "Бусагъатдагъы почтагъызны джазгъансыз.",
  },
  "mail.error.security": {
    ru: "Из соображений безопасности попробуйте выполнить действие позже.",
    en: "For security reasons, please try this action later.",
    kb: "Тынчлыкъ ючюн, бу ишни кечирек этерге кёрюгюз.",
  },
  "mail.error.request": {
    ru: "Не удалось отправить запрос на смену почты.",
    en: "Couldn't send the email change request.",
    kb: "Почта тюрлендириу запрос ийилмеди.",
  },
  "mail.error.change": {
    ru: "Не удалось изменить почту",
    en: "Couldn't change the email",
    kb: "Почта тюрленмеди",
  },
  "pass.title": {
    ru: "Смена пароля",
    en: "Change password",
    kb: "Пароль тюрлендириу",
  },
  "pass.desc": {
    ru: "Придумайте новый пароль — не короче 6 символов.",
    en: "Create a new password — at least 6 characters.",
    kb: "Джангы пароль къурагъыз — 6 белгиден къысха болмазгъа керекди.",
  },
  "pass.current": {
    ru: "Текущий пароль",
    en: "Current password",
    kb: "Бусагъатдагъы пароль",
  },
  "pass.new": {
    ru: "Новый пароль *",
    en: "New password *",
    kb: "Джангы пароль *",
  },
  "pass.repeat": {
    ru: "Повторите новый пароль *",
    en: "Repeat the new password *",
    kb: "Джангы паролну джангыдан джазыгъыз *",
  },
  "pass.error.empty": {
    ru: "Введите новый пароль.",
    en: "Enter a new password.",
    kb: "Джангы паролну джазыгъыз.",
  },
  "pass.error.short6": {
    ru: "Новый пароль должен содержать минимум 6 символов.",
    en: "The new password must contain at least 6 characters.",
    kb: "Джангы пароль эм азында 6 белгиден болургъа керекди.",
  },
  "pass.error.mismatch": {
    ru: "Новый пароль и подтверждение не совпадают.",
    en: "The new password and its confirmation do not match.",
    kb: "Джангы пароль бла бегитиу бир бирге келишмейдиле.",
  },
  "pass.error.same": {
    ru: "Новый пароль должен отличаться от текущего.",
    en: "The new password must differ from the current one.",
    kb: "Джангы пароль бусагъатдагъыдан башха болургъа керекди.",
  },
  "pass.error.weak": {
    ru: "Пароль слишком слабый.",
    en: "The password is too weak.",
    kb: "Пароль бек къарыусузду.",
  },
  "pass.error.short": {
    ru: "Пароль слишком короткий.",
    en: "The password is too short.",
    kb: "Пароль бек къысхады.",
  },
  "pass.error.reauth": {
    ru: "Для смены пароля нужно подтвердить личность повторно.",
    en: "To change the password, you need to verify your identity again.",
    kb: "Паролну тюрлендирир ючюн, кесигизни джангыдан бегитирге керексиз.",
  },
  "pass.error.nonce": {
    ru: "Не пройдена повторная проверка безопасности.",
    en: "The security re-check failed.",
    kb: "Къоркъуусузлукъ тинтиу ётмеди.",
  },
  "pass.error.current": {
    ru: "Текущий пароль указан неверно.",
    en: "The current password is incorrect.",
    kb: "Бусагъатдагъы пароль терс джазылгъанды.",
  },
  "pass.error.change": {
    ru: "Не удалось изменить пароль.",
    en: "Couldn't change the password.",
    kb: "Пароль тюрленмеди.",
  },
  "pass.success": {
    ru: "Пароль успешно изменён.",
    en: "The password has been changed.",
    kb: "Пароль тюрлендирилди.",
  },
  "name.title": {
    ru: "Изменение имени",
    en: "Name change",
    kb: "Ат тюрлендириу",
  },
  "name.current": {
    ru: "СЕЙЧАС В ПРОФИЛЕ",
    en: "CURRENTLY IN THE PROFILE",
    kb: "БУСАГЪАТДА ПРОФИЛЬДЕ",
  },
  "name.hint": {
    ru: "Имя и фамилия меняются через заявку: модератор проверит запрос и обновит профиль.",
    en: "First and last names are changed via a request: a moderator will review it and update the profile.",
    kb: "Ат бла тукъум заявка бла тюрленедиле: модератор тилекге къараб, профильни джангыртыр.",
  },
  "name.first": {
    ru: "Новое имя *",
    en: "New first name *",
    kb: "Джангы ат *",
  },
  "name.last": {
    ru: "Новая фамилия *",
    en: "New last name *",
    kb: "Джангы тукъум *",
  },
  "name.reasonPh": {
    ru: "Причина: например, опечатка при регистрации или смена фамилии *",
    en: "Reason: for example, a typo at registration or a last-name change *",
    kb: "Себеб: сёз ючюн, джазылыуда басма халат неда тукъум ауушдуруу *",
  },
  "name.error": {
    ru: "Ошибка отправки запроса",
    en: "Couldn't send the request",
    kb: "Тилек ийилмеди",
  },
  "name.sentTitle": {
    ru: "Запрос отправлен",
    en: "Request sent",
    kb: "Запрос ийилди",
  },
  "name.sentText": {
    ru: "Модератор рассмотрит запрос на изменение имени и фамилии. Ответ придёт в уведомления.",
    en: "A moderator will review the name change request. The reply will arrive in your notifications.",
    kb: "Модератор ат бла тукъум тюрлендириу тилекге къарар. Джууаб уведомлениелеге келир.",
  },
  "name.backToProfile": {
    ru: "Вернуться в профиль",
    en: "Back to profile",
    kb: "Профильге къайтыргъа",
  },
  "name.signInRetry": {
    ru: "Войдите в аккаунт и попробуйте ещё раз.",
    en: "Sign in and try again.",
    kb: "Аккаунтха кириб, дагъыда бир кере кёрюгюз.",
  },
  "myPosts.title": { ru: "Мои посты", en: "My posts", kb: "Мени постларым" },
  "myPosts.tab.open": { ru: "Открытые", en: "Open", kb: "Ачыкъла" },
  "myPosts.tab.archived": { ru: "В архиве", en: "Archived", kb: "Архивде" },
  "myPosts.loadError": {
    ru: "Не удалось загрузить посты. Попробуйте ещё раз.",
    en: "Couldn't load the posts. Please try again.",
    kb: "Постла джюкленмедиле. Дагъыда бир кере кёрюгюз.",
  },
  "myPosts.empty.open": {
    ru: "Открытых постов пока нет. Создайте первый на вкладке «Помощь».",
    en: "No open posts yet. Create your first one on the Help tab.",
    kb: "Ачыкъ постла алкъын джокъдула. Биринчисин «Болушлукъ» вкладкада этигиз.",
  },
  "myPosts.empty.archived": {
    ru: "В архиве пока пусто — сюда попадают завершённые посты.",
    en: "The archive is empty for now — completed posts end up here.",
    kb: "Архивде алкъын джукъда джокъду — мында бошалгъан постла боладыла.",
  },
  "wallSvc.limit.photosOpen": {
    ru: "В открытом блоке — не больше {N} фото",
    en: "Open section — no more than {N} photos",
    kb: "Ачыкъ блокда — {N} суратдан кёб болмазгъа керекди",
  },
  "wallSvc.limit.filesOpen": {
    ru: "В открытом блоке — не больше {N} файлов",
    en: "Open section — no more than {N} files",
    kb: "Ачыкъ блокда — {N} файлдан кёб болмазгъа керекди",
  },
  "wallSvc.limit.photosHidden": {
    ru: "В скрытом блоке — не больше {N} фото",
    en: "Hidden section — no more than {N} photos",
    kb: "Джашырылгъан блокда — {N} суратдан кёб болмазгъа керекди",
  },
  "wallSvc.limit.filesHidden": {
    ru: "В скрытом блоке — не больше {N} файлов",
    en: "Hidden section — no more than {N} files",
    kb: "Джашырылгъан блокда — {N} файлдан кёб болмазгъа керекди",
  },
  "wallSvc.limit.fileBigName": {
    ru: "Файл «{имя}» больше {N} МБ",
    en: 'The file "{имя}" is larger than {N} MB',
    kb: "«{имя}» файл {N} МБ-дан уллуду",
  },
  "wallSvc.error.create": {
    ru: "Не удалось создать пост",
    en: "Couldn't create the post",
    kb: "Пост къуралмады",
  },
  "wallSvc.error.emptyComment": {
    ru: "Пустой комментарий",
    en: "Empty comment",
    kb: "Бош комментарий",
  },
  "wallSvc.error.reportEmpty": {
    ru: "Опишите, что не так с постом",
    en: "Describe what's wrong with the post",
    kb: "Постда не терс болгъанын джазыгъыз",
  },
  "about.title": {
    ru: "О проекте",
    en: "About the project",
    kb: "Проектни юсюнден",
  },
  "about.lead": {
    ru: "«Минги-Тау» — закрытое сообщество карачаевцев и балкарцев.",
    en: "Mingi-Tau is a private community of Karachays and Balkars.",
    kb: "«Минги-Тау» — къарачай бла малкъар миллетни джабыкъ сообществосу",
  },
  "about.p1": {
    ru: "Мы разбросаны по городам и странам, но остаёмся одним народом. Здесь свои люди находят друг друга: врач подскажет, юрист разберётся, земляк встретит в чужом городе. Вход — только по приглашению, каждый человек в сообществе — чей-то знакомый.",
    en: "We are scattered across cities and countries, yet we remain one people. Here our own find each other: a doctor will advise, a lawyer will sort things out, a countryman will meet you in an unfamiliar city. Entry is by invitation only — every person in the community is someone's acquaintance.",
    kb: "Биз шахарла бла къраллагъа чачылгъанбыз, алай а бир халкъ болгъанлай турабыз. Мында кесибизни адамла бир бирлерин табадыла: доктор оноу берир, юрист болушур, бир элчи адам тыш шахарда тюбер сени. Кириу — джангыз чакъырыу блады, сообществода хар адам — кимни эсе да танышыды.",
  },
  "about.p2": {
    ru: "Проект некоммерческий: без рекламы, без продажи данных, без платных функций. Всё здесь сделано своими руками, в свободное время — для своих.",
    en: "The project is non-commercial: no ads, no data selling, no paid features. Everything here is made by hand, in our free time — for our own people.",
    kb: "Проект коммерциялы тюлдю: рекламасыз, билгилени сатыусуз, ачха тёленнген функциясыз. Мындагъы хар зат кесибизни къолубуз бла, бош заманыбызда этилгенди — кесибизникиле ючюн.",
  },
  // 21.12: блок «Команда проекта» на странице «О проекте».
  // kb — перевод Клода 21.12, владелец смотрит; правки — сюда.
  "about.teamTitle": {
    ru: "Команда проекта",
    en: "Project team",
    kb: "Проектни командасы",
  },
  "about.team.founderRole": {
    ru: "основатель",
    en: "founder",
    kb: "къурагъан",
  },
  "about.team.founderLine": {
    ru: "Разработка приложения",
    en: "App development",
    kb: "Приложенияны айнытыу",
  },
  "about.team.azamatRole": {
    ru: "развитие и продвижение",
    en: "development and promotion",
    kb: "айнытыу эмда джайыу",
  },
  "about.team.azamatLine": {
    ru: "Развитие сообщества и связь с участниками",
    en: "Community growth and communication with members",
    kb: "Сообществону айнытыу эмда адамла бла байламлыкъ",
  },
  "about.ideasTitle": {
    ru: "Идеи и замечания",
    en: "Ideas & feedback",
    kb: "Идеяла бла эсгертиуле",
  },
  "about.p3": {
    ru: "Лучшая помощь проекту — ваше участие. Заметили ошибку, чего-то не хватает, есть идея нового раздела — напишите: каждое письмо читается, многое из написанного уже стало частью приложения. И приглашайте достойных людей — сообщество растёт только через своих.",
    en: "The best help for the project is your participation. Spotted a mistake, something is missing, have an idea for a new section — write to us: every letter is read, and much of what has been written has already become part of the app. And invite worthy people — the community grows only through its own.",
    kb: "Проектге эм иги болушлукъ — сизни къатышыуугъуз. Басма халат эследигиз, бир зат джетишмейди, джангы бёлюмге идеягъыз барды — джазыгъыз: хар письмо окъулады, эс бёлюб къаралады. Тыйыншлы адамланы чакъырыгъыз — джамагъат джангыз кесибизникиле бла ёседи.",
  },
  "about.writeIdea": {
    ru: "Написать идею или замечание",
    en: "Send an idea or feedback",
    kb: "Идея неда эсгертиу джазаргъа",
  },
  "about.inviteOwn": {
    ru: "Пригласить своих",
    en: "Invite your people",
    kb: "Кесибизникилени чакъырыргъа",
  },
  "about.supportTitle": {
    ru: "Поддержать проект",
    en: "Support the project",
    kb: "Проектге болушургъа",
  },
  "about.p4": {
    ru: "Серверы, домен и защита данных оплачиваются каждый месяц. Если хотите помочь — можно сделать добровольный перевод. Это подарок проекту: он ни на что не влияет и ничего не открывает. Любая сумма — это вклад в общее дело.",
    en: "Servers, the domain, and data protection are paid for every month. If you want to help, you can make a voluntary transfer. It is a gift to the project: it does not affect anything and does not unlock anything. Any amount is a contribution to the common cause.",
    kb: "Серверле, домен эмда данныйлени къоруулау хар айсайын тёленедиле. Болушургъа сюе эсегиз — кесигизни разылыгъыгъыз бла ачха иерге боллукъсуз. Ол проектге саугъады: джукъгъа къатышмайды эмда джукъ ачмайды. Хар не сумма да джарарыкъды.",
  },
  "about.qrHint": {
    ru: "Наведите камеру телефона — откроется перевод в Т-Банке",
    en: "Point your phone camera at it — a T-Bank transfer will open",
    kb: "Телефонну камерасын буругъуз — Т-Банкда перевод ачылыр",
  },
  "about.openLink": {
    ru: "Открыть ссылку на перевод",
    en: "Open the transfer link",
    kb: "Переводну ссылкасын ачаргъа",
  },
  "about.copyLink": {
    ru: "Скопировать ссылку",
    en: "Copy the link",
    kb: "Ссылканы копия этерге",
  },
  "about.copied": {
    ru: "Ссылка скопирована",
    en: "Link copied",
    kb: "Ссылка копия этилди",
  },
  "about.footer": {
    ru: "Сау болугъуз! Спасибо, что вы с нами.",
    en: "Sau bolughuz! Thank you for being with us.",
    kb: "Сау болугъуз! Бизни бла болгъаныгъызгъа къууанабыз.",
  },
  "fav.title": { ru: "Избранное", en: "Saved", kb: "Сайланнганла" },
  "fav.empty": {
    ru: "Пока никого нет в избранном. Отмечайте людей закладкой в поиске — они появятся здесь.",
    en: "No one saved yet. Bookmark people in the search and they will appear here.",
    kb: "Сайланнганлада алкъын киши джокъду. Излеуде адамланы белги бла белгилегиз — ала мында чыгъарла.",
  },
  "know.soon": { ru: "СКОРО", en: "COMING SOON", kb: "ТЕРК БОЛЛУКЪДУ" },
  "know.articles": { ru: "Статьи", en: "Articles", kb: "Статьяла" },
  "know.articlesText": {
    ru: "Материалы о традициях, фамилиях и истории народа, а также профессиональные советы от участников сообщества.",
    en: "Materials about the traditions, family names, and history of the people, as well as professional advice from community members.",
    kb: "Халкъны адетлерини, тукъумларыны эмда тарихини юсюнден материалла, эмда джамагъатчыладан усталыкъ оноула.",
  },
  "know.events": { ru: "Афиша", en: "Events", kb: "Афиша" },
  "know.eventsText": {
    ru: "Мероприятия, посвящённые народу: концерты, встречи, праздники и памятные даты.",
    en: "Events dedicated to the people: concerts, meetings, holidays, and memorial dates.",
    kb: "Халкъгъа аталгъан ишле: концертле, тюбешиуле, байрамла эмда эсде къалгъан кюнле.",
  },
  "know.resources": { ru: "Ресурсы", en: "Resources", kb: "Ресурсла" },
  "know.resourcesText": {
    ru: "Подборка полезных сайтов, книг и приложений, связанных с карачаево-балкарской культурой и языком.",
    en: "A selection of useful websites, books, and apps related to Karachay-Balkar culture and language.",
    kb: "Къарачай-малкъар культура бла тилге байламлы хайырлы сайтланы, китабланы эмда приложенияланы джыйымы.",
  },
  "tab.people": { ru: "Люди", en: "People", kb: "Адамла" },
  "tab.help": { ru: "Помощь", en: "Help", kb: "Болушлукъ" },
  "tab.knowledge": { ru: "Знания", en: "Knowledge", kb: "Билим" },
  "tab.chats": { ru: "Чаты", en: "Chats", kb: "Чатла" },
  "a11y.tabUnread": {
    ru: "{вкладка}, непрочитанных: {N}",
    en: "{вкладка}, unread: {N}",
    kb: "{вкладка}, окъулмагъанла: {N}",
  },
  "a11y.tabNewPosts": {
    ru: "{вкладка}, есть новые посты",
    en: "{вкладка}, new posts available",
    kb: "{вкладка}, джангы постла бардыла",
  },
  "a11y.myProfile": {
    ru: "Мой профиль",
    en: "My profile",
    kb: "Мени профилим",
  },
  "a11y.bell": { ru: "Уведомления", en: "Notifications", kb: "Уведомлениеле" },
  "card.blocked": { ru: "Заблокирован", en: "Blocked", kb: "Блок этилгенди" },
  "card.done": { ru: "Завершено", en: "Completed", kb: "Бошалды" },
  "card.new": { ru: "новое", en: "new", kb: "джангы" },
  "card.hiddenMark": {
    ru: "скрытый материал",
    en: "hidden material",
    kb: "джашырылгъан материал",
  },
  "card.today": {
    ru: "сегодня {ЧЧ:ММ}",
    en: "today {ЧЧ:ММ}",
    kb: "бюгюн {ЧЧ:ММ}",
  },
  "card.yesterday": { ru: "вчера", en: "yesterday", kb: "тюнене" },
  "card.months": {
    ru: "янв · фев · мар · апр · мая · июн · июл · авг · сен · окт · ноя · дек",
    en: "Jan · Feb · Mar · Apr · May · Jun · Jul · Aug · Sep · Oct · Nov · Dec",
    kb: "янв · фев · мар · апр · мая · июн · июл · авг · сен · окт · ноя · дек",
  },
  "notif.title": {
    ru: "Уведомления",
    en: "Notifications",
    kb: "Уведомлениеле",
  },
  "notif.group.today": { ru: "Сегодня", en: "Today", kb: "Бюгюн" },
  "notif.group.yesterday": { ru: "Вчера", en: "Yesterday", kb: "Тюнене" },
  "notif.group.7days": {
    ru: "Последние 7 дней",
    en: "Last 7 days",
    kb: "Ахырлы 7 кюн",
  },
  "notif.group.30days": {
    ru: "Последние 30 дней",
    en: "Last 30 days",
    kb: "Ахырлы 30 кюн",
  },
  "notif.group.earlier": { ru: "Ранее", en: "Earlier", kb: "Алгъаракъ" },
  "notif.markAll": {
    ru: "Отметить все прочитанными",
    en: "Mark all as read",
    kb: "Барын окъулгъаннга санаргъа",
  },
  "notif.empty": {
    ru: "Пока пусто. Здесь появятся новые сообщения, решения по заявкам и события сообщества.",
    en: "Nothing here yet. New messages, decisions on requests, and community events will appear here.",
    kb: "Алкъын бошду. Мында джангы письмола, тилеклеге оноула эмда джамагъатны ишлери чыгъарыкъдыла.",
  },
  "notif.loadError": {
    ru: "Не удалось загрузить уведомления",
    en: "Couldn't load notifications",
    kb: "Уведомлениеле джюкленмедиле",
  },
  "a11y.deleteNotif": {
    ru: "Удалить уведомление",
    en: "Delete notification",
    kb: "Уведомлениени кетерирге",
  },
  "inv.title": { ru: "Инвайты", en: "Invites", kb: "Чакъырыула" },
  "inv.shareText": {
    ru: "Приглашаю вас в «Минги-Тау» — закрытое сообщество карачаевцев и балкарцев. Мой инвайт-код: {код}",
    en: "I invite you to Mingi-Tau, a private community of Karachays and Balkars. My invite code: {код}",
    kb: "Сизни «Минги-Тау»-гъа чакъырама — къарачай бла малкъар миллетни джабыкъ сообществогъа. Мени чакъырыу кодум: {код}",
  },
  // Инструкции по установке и кнопка обновления (28.12.2026).
  // Карачаевский — от владельца.
  "inv.how.section": {
    ru: "КАК УСТАНОВИТЬ",
    en: "HOW TO INSTALL",
    kb: null,
  },
  "inv.how.android": {
    ru: "Как установить «Минги-Тау» на Android:\n1. Установите приложение из RuStore: по ссылке https://www.rustore.ru/catalog/app/ru.mingitau.app или наберите в поиске RuStore «Минги-Тау».\n2. Нажмите «Регистрация», введите инвайт-код и заполните анкету.\n3. Чтобы приложение обновилось до последней версии, просто закройте его и откройте снова.",
    en: "How to install Mingi-Tau on Android:\n1. Install the app from RuStore: use the link https://www.rustore.ru/catalog/app/ru.mingitau.app or search RuStore for «Минги-Тау».\n2. Tap “Sign up”, enter the invite code and fill in your profile.\n3. To update the app to the latest version, simply close it and open it again.",
    kb: null,
  },
  "inv.how.iphone": {
    ru: "Как установить «Минги-Тау» на iPhone:\n1. Откройте в Safari сайт https://mingi-tau.ru\n2. Нажмите «Поделиться» (квадрат со стрелкой) → «На экран „Домой“» → «Добавить».\n3. Откройте Минги-Тау с новой иконки, нажмите «Регистрация», введите инвайт-код и заполните анкету.\n4. Когда анкету одобрят, включите уведомления: Стена → фото слева вверху → Настройки → «Пуш-уведомления» → «Разрешить».",
    en: "How to install Mingi-Tau on iPhone:\n1. Open https://mingi-tau.ru in Safari\n2. Tap “Share” (a square with an arrow) → “Add to Home Screen” → “Add”.\n3. Open Mingi-Tau from the new icon, tap “Sign up”, enter the invite code and fill in your profile.\n4. Once approved, turn on notifications: the Wall → photo at the top left → Settings → push notifications → “Allow”.",
    kb: null,
  },
  "pending.update": {
    ru: "Обновить приложение",
    en: "Update the app",
    kb: null,
  },
  "inv.counter.created": { ru: "Создано", en: "Created", kb: "Къуралды" },
  "inv.counter.sent": { ru: "Передано", en: "Given out", kb: "Берилди" },
  "inv.counter.invited": { ru: "Пришли", en: "Joined", kb: "Келдиле" },
  "inv.badge.sent": { ru: "ПЕРЕДАН", en: "GIVEN OUT", kb: "БЕРИЛГЕНДИ" },
  "inv.createdAt": {
    ru: "Создан: {дата}",
    en: "Created: {дата}",
    kb: "Къуралды: {дата}",
  },
  "inv.sentAt": {
    ru: "Передан: {дата}",
    en: "Given out: {дата}",
    kb: "Берилди: {дата}",
  },
  "inv.copy": { ru: "Копировать", en: "Copy", kb: "Копия этерге" },
  "inv.telegram": { ru: "Телеграм", en: "Telegram", kb: "Телеграм" },
  "inv.create": {
    ru: "Создать инвайт",
    en: "Create an invite",
    kb: "Чакъырыу къураргъа",
  },
  "inv.creating": {
    ru: "Создание...",
    en: "Creating...",
    kb: "Къурала турады...",
  },
  "inv.deleting": {
    ru: "Удаление...",
    en: "Deleting...",
    kb: "Кетериле турады...",
  },
  "inv.section.free": {
    ru: "СОЗДАННЫЕ, НО НЕ ПЕРЕДАННЫЕ",
    en: "CREATED BUT NOT GIVEN OUT",
    kb: "КЪУРАЛГЪАН, АЛАЙ А БЕРИЛМЕГЕН",
  },
  "inv.section.sent": { ru: "ПЕРЕДАННЫЕ", en: "GIVEN OUT", kb: "БЕРИЛГЕНЛЕ" },
  "inv.section.invited": {
    ru: "ПРИШЛИ ПО МОИМ ИНВАЙТАМ",
    en: "JOINED WITH MY INVITES",
    kb: "МЕНИ ЧАКЪЫРЫУЛАРЫМ БЛА КЕЛГЕНЛЕ",
  },
  "inv.empty.free": {
    ru: "Свободных инвайтов нет. Создайте новый кнопкой выше.",
    en: "No free invites. Create a new one with the button above.",
    kb: "Бош чакъырыу джокъду. Джангысын ёргерек кнопка бла къурагъыз.",
  },
  "inv.empty.sent": {
    ru: "Переданных инвайтов пока нет.",
    en: "No invites given out yet.",
    kb: "Берилген чакъырыула алкъын джокъдула.",
  },
  "inv.empty.invited": {
    ru: "По вашим инвайтам пока никто не пришёл. Человек появится здесь после того, как пройдёт регистрацию и модератор одобрит его анкету.",
    en: "No one has joined with your invites yet. A person will appear here after they register and a moderator approves their application.",
    kb: "Сизни чакъырыуларыгъыз бла алкъын киши келмегенди. Адам джазылгъандан сора эмда модератор анкетасын алгъандан сора мында чыгъарыкъды.",
  },
  "inv.copied": {
    ru: "Код скопирован. Инвайт перенесён в «Переданные», чтобы вы не отдали его дважды.",
    en: 'Code copied. The invite has been moved to "Given out" so you don\'t hand it out twice.',
    kb: "Код копия этилди. Ол экинчи кере берилмез ючюн «Берилгенлеге» кёчюрюлгенди.",
  },
  "inv.usedAt": {
    ru: "пришёл(ла) {дата}",
    en: "joined {дата}",
    kb: "{дата} келгенди",
  },
  "inv.error.load": {
    ru: "Ошибка загрузки данных",
    en: "Couldn't load the data",
    kb: "Данныйлеге джюкленмедиле",
  },
  "inv.error.create": {
    ru: "Ошибка создания инвайта",
    en: "Couldn't create the invite",
    kb: "Чакъырыу къуралмады",
  },
  "inv.error.copy": {
    ru: "Не удалось скопировать код",
    en: "Couldn't copy the code",
    kb: "Код копия этилмеди",
  },
  "inv.error.delete": {
    ru: "Ошибка удаления инвайта",
    en: "Couldn't delete the invite",
    kb: "Чакъырыу кетерилмеди",
  },
  // Понятные ошибки (29.12.2026). Карачаевский — от владельца.
  "err.postGone": {
    ru: "Этот пост уже удалён",
    en: "This post has already been deleted",
    kb: null,
  },
  "err.gone": {
    ru: "Этого уже нет: возможно, запись удалили. Обновите экран",
    en: "This is no longer available. Please refresh the screen",
    kb: null,
  },
  "err.session": {
    ru: "Нужно войти заново: выйдите и войдите в приложение ещё раз",
    en: "Please sign in again",
    kb: null,
  },
  "err.noAccess": {
    ru: "Это действие вам недоступно",
    en: "You don’t have access to this action",
    kb: null,
  },
  "err.duplicate": {
    ru: "Это уже сделано раньше, повторять не нужно",
    en: "This has already been done",
    kb: null,
  },
  "err.tooMany": {
    ru: "Слишком много попыток. Подождите пару минут и попробуйте снова",
    en: "Too many attempts. Please wait a couple of minutes",
    kb: null,
  },
  "err.tooBig": {
    ru: "Слишком большой файл или текст. Попробуйте меньше",
    en: "The file or text is too large",
    kb: null,
  },
  "err.crash.title": {
    ru: "Что-то пошло не так",
    en: "Something went wrong",
    kb: null,
  },
  "err.crash.text": {
    ru: "Попробуйте ещё раз. Если не поможет, закройте приложение и откройте снова",
    en: "Please try again. If it doesn’t help, close the app and open it again",
    kb: null,
  },
  "err.crash.retry": {
    ru: "Попробовать ещё раз",
    en: "Try again",
    kb: null,
  },
  "err.noPage.title": {
    ru: "Такой страницы нет",
    en: "Page not found",
    kb: null,
  },
  "err.noPage.text": {
    ru: "Возможно, ссылка устарела",
    en: "The link may be outdated",
    kb: null,
  },
  "err.noPage.home": {
    ru: "На главную",
    en: "Go to the main screen",
    kb: null,
  },
  "err.unknown": {
    ru: "Неизвестная ошибка",
    en: "Unknown error",
    kb: "Билмеген терслик",
  },
  "err.emailExists": {
    ru: "Аккаунт с этой почтой уже существует",
    en: "An account with this email already exists",
    kb: "Бу почта бла аккаунт барды",
  },
  "err.badCredentials": {
    ru: "Неверная почта или пароль",
    en: "Incorrect email or password",
    kb: "Почта неда пароль терсди",
  },
  "err.confirmEmail": {
    ru: "Подтвердите email перед входом",
    en: "Confirm your email before signing in",
    kb: "Кириуден алгъа email-ни бегитигиз",
  },
  "err.badEmail": {
    ru: "Некорректный email",
    en: "Invalid email",
    kb: "Email терс джазылгъанды",
  },
  "err.network": {
    ru: "Проблема с интернет-соединением",
    en: "Internet connection problem",
    kb: "Интернет бла проблема барды",
  },
  "err.signupDisabled": {
    ru: "Регистрация сейчас недоступна",
    en: "Registration is currently unavailable",
    kb: "Джазылыу бусагъатда джабыкъды",
  },
  "err.auth": {
    ru: "Ошибка авторизации",
    en: "Sign-in error",
    kb: "Кириуде терслик",
  },
  "err.inviteNotFound": {
    ru: "Инвайт-код не найден",
    en: "Invite code not found",
    kb: "Чакъырыу код табылмады",
  },
  "err.inviteUsed": {
    ru: "Этот инвайт уже использован",
    en: "This invite has already been used",
    kb: "Бу чакъырыу хайырланыб бошалгъанды",
  },
  "err.inviteInvalid": {
    ru: "Этот инвайт недействителен",
    en: "This invite is invalid",
    kb: "Бу чакъырыу джарамайды",
  },
  "err.inviteNoAccess": {
    ru: "Нет доступа к проверке инвайта",
    en: "No access to invite verification",
    kb: "Чакъырыуну тинтирге эркинлик джокъду",
  },
  "err.inviteCheck": {
    ru: "Ошибка проверки инвайта",
    en: "Invite verification error",
    kb: "Чакъырыу тинтиуде терслик",
  },
  // Уведомления (Веха 64.1): русские тексты рождаются в базе, экран
  // узнаёт их по шаблону и показывает перевод (notificationI18n.ts).
  "ntf.invite.title": {
    ru: "Новый участник по вашему инвайту",
    en: "New member via your invite",
    kb: "Сизни чакъырыуугъуз бла джангы адам",
  },
  "ntf.invite.body": {
    ru: "{имя} присоединился к сообществу по вашему приглашению.",
    en: "{имя} has joined the community via your invitation.",
    kb: "{имя} сизни чакъырыуугъуз бла сообществогъа къошулду.",
  },
  "ntf.fallback.newMember": {
    ru: "Новый участник",
    en: "New member",
    kb: "Джангы адам",
  },
  "ntf.appeal.closed": {
    ru: "Обращение закрыто",
    en: "Request closed",
    kb: "Тилек джабылды",
  },
  "ntf.appeal.closedBody": {
    ru: "Ваше обращение рассмотрено администрацией.",
    en: "Your request has been reviewed by the administration.",
    kb: "Тилегигизге администрация къарагъанды.",
  },
  "ntf.appeal.reply": {
    ru: "Ответ администрации",
    en: "Reply from the administration",
    kb: "Администрацияны джууабы",
  },
  "ntf.help.comment": {
    ru: "Новый комментарий к вашему посту",
    en: "New comment on your post",
    kb: "Постугъузгъа джангы комментарий",
  },
  "ntf.help.reply": {
    ru: "Ответ на ваш комментарий",
    en: "Reply to your comment",
    kb: "Комментарийигизге джууаб",
  },
  "ntf.help.newPost": {
    ru: "Новый пост на Стене помощи · {сфера}",
    en: "New post on the Help Wall · {сфера}",
    kb: "Болушлукъ стенада джангы пост · {сфера}",
  },
  "ntf.help.blocked": {
    ru: "Пост скрыт модерацией",
    en: "Post hidden by moderation",
    kb: "Пост модерация бла джашырылгъанды",
  },
  "ntf.help.blockedBody": {
    ru: "Ваш пост на Стене помощи заблокирован и виден только вам.",
    en: "Your post on the Help Wall has been blocked and is visible only to you.",
    kb: "Болушлукъ стенадагъы постугъуз блок этилгенди эмда джангыз сизге кёрюнеди.",
  },
  "ntf.help.blockedReason": {
    ru: "Причина: {причина}",
    en: "Reason: {причина}",
    kb: "Себеб: {причина}",
  },
  "ntf.complaint.resolved": {
    ru: "Жалоба на {имя} рассмотрена",
    en: "Your report on {имя} has been reviewed",
    kb: "{имя} юсюнден тарыгъыугъа къаралды",
  },
  "ntf.complaint.resolvedBody": {
    ru: "Мы разобрались и приняли меры. Спасибо, что помогаете беречь сообщество.",
    en: "We have looked into it and taken action. Thank you for helping to protect the community.",
    kb: "Биз тинтдик эмда мадар этдик. Джамагъатны сакълагъаныгъыз ючюн сау болугъуз.",
  },
  "ntf.complaint.rejected": {
    ru: "Жалоба на {имя} отклонена",
    en: "Your report on {имя} has been declined",
    kb: "{имя} юсюнден тарыгъыу алынмады",
  },
  "ntf.complaint.rejectedBody": {
    ru: "Мы изучили обращение и не нашли нарушений правил сообщества.",
    en: "We have reviewed the report and found no violation of the community rules.",
    kb: "Биз тарыгъыугъа къарадыкъ эмда сообществону джорукъларын бузгъан зат табмадыкъ.",
  },
  "ntf.fallback.member": { ru: "участника", en: "a member", kb: "адамны" },
  "ntf.nameChange.approved": {
    ru: "Имя изменено",
    en: "Name changed",
    kb: "Ат тюрлендирилди",
  },
  "ntf.nameChange.approvedBody": {
    ru: "Заявка одобрена. Теперь вас зовут {имя}.",
    en: "Request approved. Your name is now {имя}.",
    kb: "Заявка алынды. Энди атыгъыз — {имя}.",
  },
  "ntf.nameChange.rejected": {
    ru: "Заявка на смену имени отклонена",
    en: "Name change request declined",
    kb: "Ат тюрлендириу заявка алынмады",
  },
  "ntf.nameChange.rejectedBody": {
    ru: "Имя осталось прежним.",
    en: "Your name remains unchanged.",
    kb: "Ат алгъынча къалды.",
  },
  "ntf.nameChange.note": {
    ru: "Комментарий модератора: «{текст}»",
    en: "Moderator’s comment: “{текст}”",
    kb: "Модераторну комментарийи: «{текст}»",
  },
  "ntf.message.title": {
    ru: "Новое сообщение: {имя}",
    en: "New message: {имя}",
    kb: "Джангы письмо: {имя}",
  },
  "ntf.fallback.participant": { ru: "Участник", en: "Member", kb: "Адам" },
  "ntf.reg.approved": {
    ru: "Заявка одобрена",
    en: "Application approved",
    kb: "Заявка алынды",
  },
  "ntf.reg.approvedBody": {
    ru: "Добро пожаловать в «Минги-Тау». Теперь вам доступно всё сообщество.",
    en: "Welcome to Mingi-Tau. The whole community is now open to you.",
    kb: "«Минги-Тау»-гъа хош келигиз. Энди сизге бютеу сообщество ачыкъды.",
  },
  "ntf.reg.revision": {
    ru: "Анкету нужно исправить",
    en: "Your profile needs corrections",
    kb: "Анкетаны тюзетирге керекди",
  },
  "ntf.reg.rejected": {
    ru: "Заявка отклонена",
    en: "Application declined",
    kb: "Заявка алынмады",
  },
  "ntf.qual.confirmed": {
    ru: "Квалификация подтверждена",
    en: "Qualification confirmed",
    kb: "Квалификация бегитилгенди",
  },
  "ntf.qual.confirmedBody": {
    ru: "Ваша квалификация в категории «{сфера}» подтверждена. На Стене помощи вам доступны скрытые материалы и обсуждения этой категории.",
    en: "Your qualification in the “{сфера}” category has been confirmed. Hidden materials and discussions of this category on the Help Wall are now available to you.",
    kb: "«{сфера}» категорияда квалификациягъыз бегитилгенди. Болушлукъ стенада бу категорияны джашырылгъан материаллары бла ушакълары энди сизге ачыкъдыла.",
  },
};

// Показ 16 сфер деятельности (в базе значения остаются по-русски).
export const CATEGORY_LABELS: Record<
  string,
  { en: string | null; kb: string | null }
> = {
  Медицина: { en: "Medicine", kb: "Медицина" },
  Юриспруденция: { en: "Law", kb: "Юриспруденция" },
  Образование: { en: "Education", kb: "Билим бериу" },
  "IT и технологии": { en: "IT & Technology", kb: "IT эмда технологияла" },
  "Бизнес и финансы": { en: "Business & Finance", kb: "Бизнес эмда финансла" },
  "Строительство и недвижимость": {
    en: "Construction & Real Estate",
    kb: "Мекям ишлеучу эмда джюрюмеген мюлк",
  },
  "Логистика и транспорт": {
    en: "Logistics & Transport",
    kb: "Логистика эмда транспорт",
  },
  "Услуги и сервис": { en: "Services", kb: "Хатерлик эмда сервис" },
  "Маркетинг и медиа": { en: "Marketing & Media", kb: "Маркетинг эмда медиа" },
  "Дизайн и творчество": {
    en: "Design & Arts",
    kb: "Дизайн эмда чыгъармачылыкъ",
  },
  "Государственная служба": { en: "Public Service", kb: "Кърал къуллукъ" },
  "Наука и исследования": {
    en: "Science & Research",
    kb: "Илму эмда тинтиуле",
  },
  "Спорт и здоровье": { en: "Sports & Health", kb: "Спорт эмда саулукъ" },
  "Дом и быт": { en: "Home & Household", kb: "Юй эмда турмуш" },
  Студент: { en: "Student", kb: "Студент" },
  Другое: { en: "Other", kb: "Башха" },
};
