// Another ~115 kinds of things people leave on their devices: ~50 everyday folders (kids' drawings, renovation
// estimates, dating profiles, court papers, mortgage tables, fishing spots, 3D prints, band demos on cassettes…)
// and ~65 one-time finds with actions — honest ones that pay a little, greedy ones that pay more but can end
// with a fine, plain scams that only cost money, and finds you can buy cheaply and get an item for.
// files_extra.js merges everything into its own pools; giftWorth/short come from there (no import cycle).
import { T, L } from '../core/i18n.js';
import { fmt } from '../core/money.js';
import { earn, spend, addXP, stat } from './player.js';
import { policeFine } from './crime.js';
import { MODELS } from '../data/catalog.js';

const t3 = (s) => { const [a, b, c] = s.split('|'); return [a, b ?? a, c ?? a]; };
const tx = (s) => { const [a, b, c] = t3(s); return T(a, b, c); };
const pad = (n, k = 4) => String(n).padStart(k, '0');

// ---------------------------------------------------------------- everyday folders
// [key, kinds, folder, files: [type, name, text, size?, emoji?]] — 2–4 files of a folder show up
const P = 'phone', TB = 'tablet', LP = 'laptop', H = 'hdd', N = 'nas', O = 'office', U = 'usb', S = 'secure', C = 'card', CAM = 'camera', D = 'drone', CON = 'console', DC = 'dashcam';
const FOLDERS = [
  ['kids', [P, TB, LP], 'Детское|Дитяче|Kids', [
    ['photo', 'Рисунок «моя семья».jpg|Малюнок «моя сімʼя».jpg|Drawing “my family”.jpg', 'Семья из палочек, у папы огромные усы|Сімʼя з паличок, у тата величезні вуса|A stick-figure family, dad has a huge moustache', 1.2, '🖍'],
    ['archive', 'Мультики (120 серий)|Мультики (120 серій)|Cartoons (120 episodes)', '', 9000],
    ['text', 'Расписание кружков.txt|Розклад гуртків.txt|Club timetable.txt', 'Пн — шахматы, Ср — бассейн, Пт — робототехника (оплатить!!!)|Пн — шахи, Ср — басейн, Пт — робототехніка (оплатити!!!)|Mon — chess, Wed — pool, Fri — robotics (PAY!!!)'],
    ['audio', 'Голосовое: «папа, купи слайм».m4a|Голосове: «тато, купи слайм».m4a|Voice: “dad, buy me slime”.m4a', 'Ребёнок 40 секунд перечисляет цвета слайма|Дитина 40 секунд перелічує кольори слайму|A kid lists slime colours for 40 seconds', 0.4],
  ]],
  ['dating', [P], 'Знакомства|Знайомства|Dating', [
    ['photo', 'Анкета_фото_с_рыбой.jpg|Анкета_фото_з_рибою.jpg|Profile_pic_with_fish.jpg', 'Мужчина гордо держит щуку|Чоловік гордо тримає щуку|A man proudly holding a pike', 2.1, '🐟'],
    ['text', 'Шаблон_первого_сообщения.txt|Шаблон_першого_повідомлення.txt|First_message_template.txt', 'Привет, ты похожа на мою следующую ошибку 😏|Привіт, ти схожа на мою наступну помилку 😏|Hi, you look like my next mistake 😏'],
    ['photo', 'Матчи (0).png|Метчі (0).png|Matches (0).png', 'Экран: у вас пока нет совпадений|Екран: у вас поки немає збігів|Screen: no matches yet', 0.3, '💔'],
  ]],
  ['car', [P, LP, U], 'Машина|Машина|Car', [
    ['doc', 'Страховка_скан.pdf|Страховка_скан.pdf|Insurance_scan.pdf', 'Полис до марта, вписаны трое водителей|Поліс до березня, вписано трьох водіїв|Policy until March, three drivers listed', 0.6],
    ['doc', 'Сервисная книжка.xlsx|Сервісна книжка.xlsx|Service log.xlsx', 'Масло: 2019. Ремень: «потом»|Масло: 2019. Ремінь: «потім»|Oil: 2019. Timing belt: “later”', 0.1],
    ['photo', 'Фото_после_ДТП.jpg|Фото_після_ДТП.jpg|After_the_crash.jpg', 'Помятое крыло на парковке ТЦ|Мʼяте крило на парковці ТЦ|A dented wing at a mall car park', 3.4, '🚗'],
    ['photo', 'Чек_шиномонтаж.jpg|Чек_шиномонтаж.jpg|Tyre_shop_receipt.jpg', 'Четыре колеса, балансировка и «кофе за счёт заведения»|Чотири колеса, балансування й «кава від закладу»|Four wheels, balancing and “coffee on the house”', 0.8, '🧾'],
  ]],
  ['reno', [P, LP, TB], 'Ремонт|Ремонт|Renovation', [
    ['doc', 'Смета_ремонта_v12.xlsx|Кошторис_ремонту_v12.xlsx|Renovation_budget_v12.xlsx', 'Было 8 000 $, стало 30 000 $, конца не видно|Було 8 000 $, стало 30 000 $, кінця не видно|Was $8,000, now $30,000, no end in sight', 0.2],
    ['photo', 'Плитка_варианты (48).jpg|Плитка_варіанти (48).jpg|Tile_options (48).jpg', '48 почти одинаковых серых плиток|48 майже однакових сірих плиток|48 nearly identical grey tiles', 2.2, '🧱'],
    ['audio', 'Прораб_голосовые.ogg|Виконроб_голосові.ogg|Foreman_voice_notes.ogg', '«Завтра точно буду» ×37|«Завтра точно буду» ×37|“I’ll definitely be there tomorrow” ×37', 6],
    ['doc', 'План_кухни.dwg|План_кухні.dwg|Kitchen_plan.dwg', 'Холодильник не влезает. Уже заказан.|Холодильник не влазить. Уже замовлений.|The fridge doesn’t fit. Already ordered.', 1.4],
  ]],
  ['fitness', [P, TB], 'Спорт|Спорт|Fitness', [
    ['doc', 'Вес_дневник.xlsx|Вага_щоденник.xlsx|Weight_log.xlsx', '92 → 91,5 → 93 (Новый год) → 92|92 → 91,5 → 93 (Новий рік) → 92|92 → 91.5 → 93 (New Year) → 92', 0.1],
    ['photo', 'До_после.jpg|До_після.jpg|Before_after.jpg', '«После» — тот же человек, но лучше свет|«Після» — та сама людина, але краще світло|“After” is the same person in better light', 2.5, '💪'],
    ['doc', 'Пробежки.gpx|Пробіжки.gpx|Runs.gpx', '342 км за год, все по одному кругу у дома|342 км за рік, усі одним колом біля дому|342 km a year, all the same lap round the block', 0.9],
  ]],
  ['recipes', [P, TB, LP, U], 'Рецепты|Рецепти|Recipes', [
    ['photo', 'Пирог_бабушкин.jpg|Пиріг_бабусин.jpg|Grandmas_pie.jpg', 'Пирог с капустой на старом противне|Пиріг з капустою на старому деку|A cabbage pie on an old baking tray', 2, '🥧'],
    ['text', 'Наливка_вишнёвая.txt|Наливка_вишнева.txt|Cherry_liqueur.txt', 'Сахар 1 кг, вишня 3 кг, терпение 3 месяца|Цукор 1 кг, вишня 3 кг, терпіння 3 місяці|Sugar 1 kg, cherries 3 kg, patience 3 months'],
    ['doc', 'ПП_меню_на_неделю.pdf|ПП_меню_на_тиждень.pdf|Healthy_menu_week.pdf', 'Пн: гречка. Вт: гречка. Ср: «сорвался, шаурма»|Пн: гречка. Вт: гречка. Ср: «зірвався, шаурма»|Mon: buckwheat. Tue: buckwheat. Wed: “gave in, shawarma”', 0.3],
  ]],
  ['pet', [P, TB], 'Питомец|Улюбленець|Pet', [
    ['doc', 'Справка_ветклиники.pdf|Довідка_ветклініки.pdf|Vet_certificate.pdf', 'Прививки сделаны, чип 643…, характер — «кусается»|Щеплення зроблено, чип 643…, характер — «кусається»|Vaccinated, chip 643…, temper: “bites”', 0.4],
    ['archive', 'Кот_спит (214 фото)|Кіт_спить (214 фото)|Cat_sleeping (214 photos)', '', 640],
    ['video', 'Кот сбивает кружку.mp4|Кіт збиває кухоль.mp4|Cat knocks a mug over.mp4', 'Медленно, глядя в камеру|Повільно, дивлячись у камеру|Slowly, looking into the camera', 24, '🐈'],
  ]],
  ['travel', [P, LP, TB, C, CAM], 'Путешествия|Подорожі|Travel', [
    ['archive', 'Турция_2019 (600 фото)|Туреччина_2019 (600 фото)|Turkey_2019 (600 photos)', '', 2400],
    ['doc', 'Виза_анкета.pdf|Віза_анкета.pdf|Visa_form.pdf', 'Анкета на визу с паспортными данными|Анкета на візу з паспортними даними|A visa form with passport details', 0.8],
    ['photo', 'Чек_дьюти_фри.jpg|Чек_дьюті_фрі.jpg|Duty_free_receipt.jpg', 'Духи, сигареты и огромный шоколад на 300 €|Парфуми, цигарки й величезний шоколад на 300 €|Perfume, cigarettes and a giant chocolate bar, €300', 0.7, '🧴'],
    ['text', 'Маршрут_по_горам.txt|Маршрут_горами.txt|Mountain_route.txt', 'День 3: «дорога закончилась, дальше пешком»|День 3: «дорога закінчилася, далі пішки»|Day 3: “the road ended, walking from here”'],
  ]],
  ['uni', [LP, U, TB], 'Универ|Універ|Uni', [
    ['doc', 'Шпоры_матан.docx|Шпори_матан.docx|Maths_cheat_sheet.docx', 'Шрифт 4, поля 0, совесть 0|Шрифт 4, поля 0, совість 0|Font size 4, margins 0, conscience 0', 0.2],
    ['audio', 'Лекции_диктофон (32 ч)|Лекції_диктофон (32 год)|Lectures_recorded (32 h)', 'Половина — шум вентилятора|Половина — шум вентилятора|Half of it is the fan', 900],
    ['doc', 'Отчёт_по_практике.docx|Звіт_з_практики.docx|Internship_report.docx', 'Скачан за 150 грн, чужое имя не заменили|Завантажений за 150 грн, чуже імʼя не замінили|Bought for 150 UAH, someone else’s name still inside', 1.1],
  ]],
  ['beats', [LP, H, U], 'Битмейкинг|Бітмейкінг|Beatmaking', [
    ['doc', 'Бит_для_рэпера_v14.flp|Біт_для_репера_v14.flp|Beat_for_rapper_v14.flp', 'Проект: 808 на 140 bpm, «рэпер так и не заплатил»|Проєкт: 808 на 140 bpm, «репер так і не заплатив»|Project: 808 at 140 bpm, “the rapper never paid”', 12],
    ['archive', 'Сэмплы (12 ГБ)|Семпли (12 ГБ)|Samples (12 GB)', '', 12000],
    ['audio', 'Трек «Районы» (мастер).wav|Трек «Райони» (мастер).wav|Track “Blocks” (master).wav', 'Сведено в наушниках за 30 $|Зведено в навушниках за 30 $|Mixed on $30 headphones', 48],
  ]],
  ['channel', [LP, H, C, CAM], 'Канал|Канал|Channel', [
    ['doc', 'Влог_37_монтаж.prproj|Влог_37_монтаж.prproj|Vlog_37_edit.prproj', 'Проект монтажа, 14 часов работы ради 300 просмотров|Проєкт монтажу, 14 годин роботи заради 300 переглядів|Edit project: 14 hours for 300 views', 40],
    ['photo', 'Превью «Я В ШОКЕ».psd|Превʼю «Я В ШОЦІ».psd|Thumbnail “I’M SHOCKED”.psd', 'Открытый рот, красная стрелка, жёлтый текст|Відкритий рот, червона стрілка, жовтий текст|Open mouth, red arrow, yellow text', 80, '😱'],
    ['photo', 'Статистика.png|Статистика.png|Analytics.png', '214 подписчиков, из них 30 — боты|214 підписників, з них 30 — боти|214 subscribers, 30 of them bots', 0.3, '📊'],
  ]],
  ['stream', [LP, H], 'Стрим|Стрім|Stream', [
    ['text', 'OBS_сцены.json|OBS_сцени.json|OBS_scenes.json', 'Сцена «Отошёл», сцена «Плачу», сцена «Донаты»|Сцена «Відійшов», сцена «Плачу», сцена «Донати»|Scenes: “AFK”, “Crying”, “Donations”'],
    ['doc', 'Донаты (выписка).xlsx|Донати (виписка).xlsx|Donations (statement).xlsx', 'Самый крупный донат — 2 $ «на хлеб»|Найбільший донат — 2 $ «на хліб»|The biggest donation: $2 “for bread”', 0.1],
    ['video', 'Клип: уснул на стриме.mp4|Кліп: заснув на стрімі.mp4|Clip: fell asleep on stream.mp4', 'Чат 3 часа пишет «ты живой?»|Чат 3 години пише «ти живий?»|Chat spams “are you alive?” for 3 hours', 220, '😴'],
  ]],
  ['jobhunt', [LP, P, U], 'Поиск работы|Пошук роботи|Job hunt', [
    ['doc', 'Резюме_v23_ФИНАЛ.pdf|Резюме_v23_ФІНАЛ.pdf|CV_v23_FINAL.pdf', 'Навыки: «стрессоустойчивость, Excel (базовый)»|Навички: «стресостійкість, Excel (базовий)»|Skills: “stress resistance, Excel (basic)”', 0.2],
    ['doc', 'Сопроводительное.docx|Супровідний лист.docx|Cover_letter.docx', 'Уважаемый [НАЗВАНИЕ КОМПАНИИ], всю жизнь мечтал…|Шановний [НАЗВА КОМПАНІЇ], усе життя мріяв…|Dear [COMPANY NAME], I have always dreamed…', 0.1],
    ['archive', 'Отказы (41 письмо)|Відмови (41 лист)|Rejections (41 emails)', '«Мы вам перезвоним» ×41|«Ми вам передзвонимо» ×41|“We’ll call you back” ×41', 2],
  ]],
  ['court', [LP, O, S], 'Суд|Суд|Court', [
    ['doc', 'Иск_к_соседу.docx|Позов_до_сусіда.docx|Claim_against_neighbour.docx', 'Залив квартиры, ущерб 3 000 $. Сосед: «это трубы»|Залиття квартири, збитки 3 000 $. Сусід: «це труби»|Flooded flat, $3,000 damage. Neighbour: “it’s the pipes”', 0.3],
    ['doc', 'Решение_суда.pdf|Рішення_суду.pdf|Court_ruling.pdf', 'Иск удовлетворить частично. Сосед подал апелляцию.|Позов задовольнити частково. Сусід подав апеляцію.|Claim partly granted. The neighbour appealed.', 0.9],
    ['photo', 'Фото_залива.jpg|Фото_залиття.jpg|Flood_photo.jpg', 'Жёлтое пятно на потолке в форме Австралии|Жовта пляма на стелі у формі Австралії|A yellow ceiling stain shaped like Australia', 2.8, '💧'],
  ]],
  ['mortgage', [LP, P, O], 'Ипотека|Іпотека|Mortgage', [
    ['doc', 'График_платежей_25_лет.xlsx|Графік_платежів_25_років.xlsx|Payments_25_years.xlsx', 'Переплата — ещё две такие квартиры|Переплата — ще дві такі квартири|Overpayment: two more flats like it', 0.2],
    ['doc', 'Справка_о_доходах.pdf|Довідка_про_доходи.pdf|Income_statement.pdf', 'Справка о зарплате для банка|Довідка про зарплату для банку|A salary statement for the bank', 0.3],
    ['doc', 'Если_досрочно.xlsx|Якщо_достроково.xlsx|If_paid_early.xlsx', 'Вывод: «никогда»|Висновок: «ніколи»|Conclusion: “never”', 0.1],
  ]],
  ['medical', [P, LP, TB], 'Медицина|Медицина|Medical', [
    ['doc', 'Анализы.pdf|Аналізи.pdf|Lab_results.pdf', 'Холестерин — «ну такое». Витамин D — «где ты»|Холестерин — «ну таке». Вітамін D — «де ти»|Cholesterol: “meh”. Vitamin D: “where are you”', 0.5],
    ['photo', 'Снимок_зуба.jpg|Знімок_зуба.jpg|Tooth_xray.jpg', 'Рентген: зуб мудрости растёт горизонтально|Рентген: зуб мудрості росте горизонтально|X-ray: a wisdom tooth growing sideways', 1.1, '🦷'],
    ['photo', 'Рецепт_очки.jpg|Рецепт_окуляри.jpg|Glasses_prescription.jpg', 'Минус 2,5 и «носить постоянно»|Мінус 2,5 і «носити постійно»|−2.5 and “wear them at all times”', 0.4, '👓'],
  ]],
  ['dacha', [P, TB, C, CAM], 'Дача|Дача|Allotment', [
    ['doc', 'Рассада_календарь.xlsx|Розсада_календар.xlsx|Seedlings_calendar.xlsx', 'Помидоры — 1 марта, огурцы — «когда соседка посадит»|Помідори — 1 березня, огірки — «коли сусідка посадить»|Tomatoes on 1 March, cucumbers “when the neighbour plants hers”', 0.1],
    ['photo', 'Урожай_кабачков.jpg|Урожай_кабачків.jpg|Courgette_harvest.jpg', 'Гора кабачков, никому не нужных|Гора кабачків, нікому не потрібних|A mountain of courgettes nobody wants', 3, '🥒'],
    ['photo', 'Схема_грядок.png|Схема_грядок.png|Bed_layout.png', 'План грядок, нарисованный на обоях|План грядок, намальований на шпалерах|A bed layout drawn on wallpaper', 0.6, '🗺'],
  ]],
  ['fishing', [P, C, CAM, D], 'Рыбалка|Риболовля|Fishing', [
    ['photo', 'Щука_8кг.jpg|Щука_8кг.jpg|Pike_8kg.jpg', 'На весах видно 3,2 кг|На вагах видно 3,2 кг|The scale clearly says 3.2 kg', 3.3, '🐟'],
    ['doc', 'Точки_на_озере.gpx|Точки_на_озері.gpx|Lake_spots.gpx', 'Секретные места. НИКОМУ!|Секретні місця. НІКОМУ!|Secret spots. TELL NOBODY!', 0.1],
    ['video', 'Упустил_сома.mp4|Упустив_сома.mp4|Lost_the_catfish.mp4', 'Минута тишины и одно очень громкое слово|Хвилина тиші й одне дуже гучне слово|A minute of silence, then one very loud word', 90, '🎣'],
  ]],
  ['tuning', [LP, U, H], 'Тюнинг|Тюнінг|Tuning', [
    ['archive', 'Прошивка_ЭБУ_stage2.bin|Прошивка_ЕБУ_stage2.bin|ECU_stage2.bin', 'Прошивка блока управления «на свой страх и риск»|Прошивка блоку керування «на власний ризик»|An ECU map “at your own risk”', 2],
    ['doc', 'Замеры_0-100.csv|Заміри_0-100.csv|0-60_runs.csv', '7,9 с → 7,6 с. Стоило 900 $|7,9 с → 7,6 с. Коштувало 900 $|7.9 s → 7.6 s. Cost $900', 0.01],
    ['photo', 'Выхлоп.jpg|Вихлоп.jpg|Exhaust.jpg', 'Огонь из выхлопа на заправке. Охранник не оценил|Вогонь із вихлопу на заправці. Охоронець не оцінив|Flames from the exhaust at a petrol station. The guard wasn’t impressed', 2.4, '🔥'],
  ]],
  ['receipts', [P, TB], 'Чеки|Чеки|Receipts', [
    ['archive', 'Чеки_за_год (412)|Чеки_за_рік (412)|Receipts_year (412)', '', 180],
    ['doc', 'Возврат_пылесоса.pdf|Повернення_пилососа.pdf|Vacuum_return.pdf', 'Причина возврата: «передумала»|Причина повернення: «передумала»|Reason for return: “changed my mind”', 0.2],
    ['photo', 'Гарантия_холодильник.jpg|Гарантія_холодильник.jpg|Fridge_warranty.jpg', 'Гарантийный талон, печать смазана|Гарантійний талон, печатка розмазана|A warranty card with a smudged stamp', 0.9, '🧾'],
  ]],
  ['officelife', [LP, O], 'Офис|Офіс|Office', [
    ['doc', 'График_отпусков.xlsx|Графік_відпусток.xlsx|Leave_schedule.xlsx', 'Все хотят в августе. Бухгалтерия — дважды.|Усі хочуть у серпні. Бухгалтерія — двічі.|Everyone wants August. Accounting twice.', 0.1],
    ['video', 'Корпоратив.mp4|Корпоратив.mp4|Office_party.mp4', 'Директор поёт шансон в микрофон от караоке|Директор співає шансон у мікрофон від караоке|The boss singing chanson into a karaoke mic', 600, '🕺'],
    ['doc', 'Объяснительная.docx|Пояснювальна.docx|Explanation.docx', '«Опоздал, потому что лифт поехал не туда»|«Запізнився, бо ліфт поїхав не туди»|“Late because the lift went the wrong way”', 0.05],
  ]],
  ['shop', [LP, O, U], 'Магазинчик|Крамничка|Little shop', [
    ['doc', 'Накладные.pdf|Накладні.pdf|Invoices.pdf', 'Поставщик привёз 40 ящиков вместо 4|Постачальник привіз 40 ящиків замість 4|The supplier delivered 40 crates instead of 4', 1],
    ['doc', 'Долги_покупателей.xlsx|Борги_покупців.xlsx|Customer_tabs.xlsx', 'Тётя Валя — 12 $, дядя Коля — «в следующий раз»|Тітка Валя — 12 $, дядько Коля — «наступного разу»|Aunt Valya $12, uncle Kolya “next time”', 0.1],
    ['doc', 'Прайс_кофе.docx|Прайс_кава.docx|Coffee_prices.docx', 'Капучино — 1,5 $. «С корицей — +10 центов, не забывай!»|Капучино — 1,5 $. «З корицею — +10 центів, не забувай!»|Cappuccino $1.50. “Cinnamon +10 cents, don’t forget!”', 0.1],
  ]],
  ['mods', [LP, H], 'Моды|Моди|Mods', [
    ['archive', 'Моды_для_Скайрима (1 300)|Моди_для_Скайріма (1 300)|Skyrim_mods (1,300)', 'Игра больше не запускается|Гра більше не запускається|The game no longer launches', 46000],
    ['exe', 'Читы_CS.exe|Чити_CS.exe|CS_cheats.exe', 'Антивирус против, владелец — за|Антивірус проти, власник — за|The antivirus says no, the owner said yes', 3],
    ['game', 'Сохранение_перед_боссом.sav|Збереження_перед_босом.sav|Save_before_boss.sav', '400 попыток. Босс жив.|400 спроб. Бос живий.|400 attempts. The boss lives.', 2],
  ]],
  ['emu', [LP, U, CON], 'Эмулятор|Емулятор|Emulator', [
    ['archive', 'ROMs_Денди (2 400 игр)|ROMs_Денді (2 400 ігор)|NES_ROMs (2,400 games)', '', 300],
    ['game', 'Танчики.nes|Танчики.nes|Battle_City.nes', 'Самая заигранная игра на флешке|Найзаграніша гра на флешці|The most played game on the drive', 0.03],
    ['photo', 'Рекорд_в_тетрис.png|Рекорд_у_тетріс.png|Tetris_record.png', '999 999 очков. Скрин сделан на телефон с экрана|999 999 очок. Скрин зроблено телефоном з екрана|999,999 points. Shot on a phone pointed at the screen', 1.8, '🧱'],
  ]],
  ['retouch', [LP, H], 'Фотошоп|Фотошоп|Photoshop', [
    ['photo', 'Свадьба_до_после.psd|Весілля_до_після.psd|Wedding_before_after.psd', 'Невесте убрали прыщ, жениху — живот|Нареченій прибрали прищ, нареченому — живіт|A spot removed from the bride, a belly from the groom', 180, '💍'],
    ['archive', 'Экшены_для_инсты.atn|Екшени_для_інсти.atn|Insta_actions.atn', '', 4],
    ['archive', 'Шрифты (3 000)|Шрифти (3 000)|Fonts (3,000)', 'Используется Comic Sans|Використовується Comic Sans|Comic Sans is used', 900],
  ]],
  ['print3d', [LP, U], '3D‑печать|3D‑друк|3D printing', [
    ['doc', 'Фигурка_Йоды.stl|Фігурка_Йоди.stl|Yoda_figure.stl', 'Модель на 18 часов печати|Модель на 18 годин друку|An 18-hour print', 24],
    ['doc', 'Деталь_для_пылесоса.stl|Деталь_для_пилососа.stl|Vacuum_part.stl', 'Сэкономил 2 $, потратил 3 дня|Заощадив 2 $, витратив 3 дні|Saved $2, spent 3 days', 0.4],
    ['photo', 'Брак_печати.jpg|Брак_друку.jpg|Failed_print.jpg', 'Пластиковые спагетти по всему столу|Пластикові спагеті по всьому столу|Plastic spaghetti all over the desk', 2, '🍝'],
  ]],
  ['flightlog', [D, P], 'Полёты|Польоти|Flights', [
    ['text', 'Полётные_логи.txt|Польотні_логи.txt|Flight_logs.txt', 'Потеря сигнала над озером. Вернулся сам. Как — неясно.|Втрата сигналу над озером. Повернувся сам. Як — незрозуміло.|Lost signal over the lake. Came back on its own. Nobody knows how.'],
    ['photo', 'Панорама_района.jpg|Панорама_району.jpg|District_panorama.jpg', 'Район сверху: видно все гаражи и одну тайную баню|Район згори: видно всі гаражі й одну таємну лазню|The district from above: every garage and one secret sauna', 9, '🏙'],
  ]],
  ['nightdrive', [DC], 'Ночь|Ніч|Night', [
    ['video', 'Туман_на_трассе.MP4|Туман_на_трасі.MP4|Fog_on_the_highway.MP4', 'В тумане у обочины кто‑то стоит. Через 10 секунд — никого.|У тумані біля узбіччя хтось стоїть. Через 10 секунд — нікого.|Someone stands by the road in the fog. Ten seconds later — nobody.', 140, '🌫'],
    ['video', 'Парковка_ручка_двери.MP4|Парковка_ручка_дверей.MP4|Parking_door_handle.MP4', 'Кто‑то в капюшоне дёргает ручку и уходит|Хтось у капюшоні смикає ручку й іде|Someone in a hood tries the handle and walks off', 120, '🦹'],
  ]],
  ['couch', [CON], 'Вечеринка|Вечірка|Party', [
    ['photo', 'Финал_3-2.png|Фінал_3-2.png|Final_3-2.png', 'Скрин победы в финале — «отправить всем»|Скрин перемоги у фіналі — «надіслати всім»|A final win screenshot — “send to everyone”', 0.6, '⚽'],
    ['video', 'Друг_кинул_геймпад.mp4|Друг_кинув_геймпад.mp4|Friend_threw_the_pad.mp4', 'Геймпад летит в телевизор. Телевизор — всё.|Геймпад летить у телевізор. Телевізору — все.|The pad flies into the TV. The TV is done.', 60, '📺'],
  ]],
  ['playlist', ['ipod'], 'Плейлисты|Плейлисти|Playlists', [
    ['music', 'Для пробежки (только Rammstain)|Для пробіжки (тільки Rammstain)|Running (only Rammstain)', '', 400],
    ['audio', 'Подкаст про НЛО (38 выпусков)|Подкаст про НЛО (38 випусків)|UFO podcast (38 episodes)', '', 1900],
    ['audio', 'Аудиокнига «Мастер и Маргарита»|Аудіокнига «Майстер і Маргарита»|Audiobook “The Master and Margarita”', '', 700],
  ]],
  ['meetings', ['dictaphone', P], 'Записи|Записи|Recordings', [
    ['audio', 'Совещание (2 ч, по делу — 4 мин)|Нарада (2 год, по суті — 4 хв)|Meeting (2 h, 4 min of substance)', '', 110],
    ['audio', 'Лекция профессора.m4a|Лекція професора.m4a|Professor_lecture.m4a', 'На фоне кто‑то громко храпит|На фоні хтось гучно хропе|Someone snores loudly in the background', 60],
    ['audio', 'Разговор с арендодателем.m4a|Розмова з орендодавцем.m4a|Talk_with_landlord.m4a', 'Записано «на всякий случай»: обещал вернуть залог|Записано «про всяк випадок»: обіцяв повернути заставу|Recorded “just in case”: he promised to return the deposit', 12],
  ]],
  ['floppy2', ['floppy'], 'Дискета|Дискета|Floppy', [
    ['archive', 'DOOM2_диск3из5.zip|DOOM2_диск3з5.zip|DOOM2_disk3of5.zip', 'Дисков 1, 2, 4 и 5 нет|Дисків 1, 2, 4 і 5 немає|Disks 1, 2, 4 and 5 are missing', 1.4],
    ['doc', 'Реферат_1998.doc|Реферат_1998.doc|Essay_1998.doc', 'Реферат «Компьютеры будущего»: «у каждого будет 64 МБ памяти»|Реферат «Компʼютери майбутнього»: «у кожного буде 64 МБ памʼяті»|“Computers of the future”: “everyone will have 64 MB of RAM”', 0.04],
    ['exe', 'OneHalf.com|OneHalf.com|OneHalf.com', 'Старый вирус. Лечить!|Старий вірус. Лікувати!|An old virus. Clean it!', 0.004],
  ]],
  ['homevideo', ['vhs', 'cassette', 'dvd', 'minidv'], 'Домашнее видео|Домашнє відео|Home video', [
    ['video', 'Свадьба тёти Люды 1994|Весілля тітки Люди 1994|Aunt Lyuda’s wedding 1994', 'Дядя Толя пляшет на столе|Дядько Толя танцює на столі|Uncle Tolya dancing on the table', 900, '💒'],
    ['video', 'Выпускной 2001|Випускний 2001|Graduation 2001', 'Белые банты, «Выпускной вальс» и слёзы|Білі банти, «Випускний вальс» і сльози|White bows, the graduation waltz, tears', 900, '🎓'],
    ['video', 'Записано с ТВ: шоу + реклама|Записано з ТБ: шоу + реклама|Taped off TV: a show + ads', 'Реклама 90‑х смешнее самого шоу|Реклама 90‑х смішніша за саме шоу|The 90s ads are funnier than the show', 900, '📺'],
  ]],
  ['mixcd', ['cd', 'dvd'], 'Сборник|Збірка|Mix disc', [
    ['music', 'Дискотека 2003 (лучшее)|Дискотека 2003 (найкраще)|Disco 2003 (best of)', '', 680],
    ['exe', 'Драйвера на принтер|Драйвери на принтер|Printer drivers', 'Принтер давно на свалке|Принтер давно на смітнику|The printer is long gone', 120],
    ['archive', 'Фото_с_мыльницы_2005|Фото_з_мильниці_2005|Point_and_shoot_2005', 'Все фото — с датой оранжевыми цифрами|Усі фото — з датою помаранчевими цифрами|Every photo has the date stamped in orange', 300],
  ]],
  ['genealogy', [N, H], 'Семейный архив|Сімейний архів|Family archive', [
    ['archive', 'Оцифровка альбома (1 900 сканов)|Оцифрування альбому (1 900 сканів)|Album scans (1,900)', 'Бабушкины альбомы, отсканированные за зиму|Бабусині альбоми, відскановані за зиму|Grandma’s albums, scanned over a winter', 9000],
    ['doc', 'Родословная.ged|Родовід.ged|Family_tree.ged', 'Прадед — то ли граф, то ли конюх графа|Прадід — чи то граф, чи то конюх графа|Great-grandad: either a count or the count’s groom', 0.4],
    ['video', 'Юбилей_деда.mp4|Ювілей_діда.mp4|Grandad_anniversary.mp4', 'Тост на 14 минут|Тост на 14 хвилин|A 14-minute toast', 1400, '🥂'],
  ]],
  ['homeserver', [N], 'Сервер|Сервер|Server', [
    ['text', 'docker-compose.yml|docker-compose.yml|docker-compose.yml', 'Облако, умный дом и какой‑то контейнер, который майнит|Хмара, розумний дім і якийсь контейнер, що майнить|A cloud, smart home and some container that mines'],
    ['archive', 'Бэкапы телефонов (4)|Бекапи телефонів (4)|Phone backups (4)', 'Резервные копии всей семьи|Резервні копії всієї родини|Backups of the whole family', 160000],
  ]],
  ['stock', [O, S], 'Склад|Склад|Warehouse', [
    ['archive', 'Z-отчёты_кассы.zip|Z-звіти_каси.zip|Till_Z_reports.zip', '', 40],
    ['doc', 'Пропуски_сотрудников.xlsx|Перепустки_працівників.xlsx|Staff_badges.xlsx', 'Фото и номера пропусков|Фото й номери перепусток|Photos and badge numbers', 2],
    ['doc', 'Инвентаризация.xlsx|Інвентаризація.xlsx|Stocktake.xlsx', 'Числится 40 ноутбуков, по факту — 31|Числиться 40 ноутбуків, фактично — 31|40 laptops on paper, 31 on the shelf', 0.3],
  ]],
  ['access', [O, N], 'Охрана|Охорона|Security', [
    ['video', 'Камеры_склада (7 дней)|Камери_складу (7 днів)|Warehouse_cams (7 days)', 'Неделя записей, в основном — пустой коридор|Тиждень записів, переважно — порожній коридор|A week of footage, mostly an empty corridor', 40000, '📹'],
    ['doc', 'Журнал_доступа.csv|Журнал_доступу.csv|Access_log.csv', 'Склад открывали в 02:14 картой уволенного|Склад відчиняли о 02:14 карткою звільненого|The warehouse opened at 02:14 with a fired worker’s card', 0.4],
  ]],
  ['startup', [S, LP], 'Стартап|Стартап|Startup', [
    ['doc', 'NDA_подписано.pdf|NDA_підписано.pdf|NDA_signed.pdf', 'Соглашение о неразглашении на 3 года|Угода про нерозголошення на 3 роки|A 3-year non-disclosure agreement', 0.5],
    ['archive', 'Прототип_v0.3_НЕ_РАСПРОСТРАНЯТЬ.zip|Прототип_v0.3_НЕ_ПОШИРЮВАТИ.zip|Prototype_v0.3_DO_NOT_SHARE.zip', '', 240],
    ['doc', 'Питч_для_инвесторов.pptx|Пітч_для_інвесторів.pptx|Investor_pitch.pptx', 'Рынок — 4 млрд $, выручка — 0 $|Ринок — 4 млрд $, виручка — 0 $|Market: $4 billion. Revenue: $0', 12],
  ]],
  ['portraits', [C, CAM], 'Портреты|Портрети|Portraits', [
    ['photo', 'Портреты_в_парке.CR2|Портрети_в_парку.CR2|Park_portraits.CR2', 'Девушка в листьях, золотой час|Дівчина в листі, золота година|A girl in autumn leaves, golden hour', 28, '🌳'],
    ['photo', 'Предметка_для_Оликса.jpg|Предметка_для_Олікса.jpg|Product_shots.jpg', 'Кроссовки на фоне ковра|Кросівки на тлі килима|Sneakers on a carpet backdrop', 6, '📦'],
  ]],
  ['concert', [C, CAM, P], 'Концерт|Концерт|Concert', [
    ['archive', 'Концерт (380 размытых фото)|Концерт (380 розмитих фото)|Concert (380 blurry photos)', '', 1500],
    ['video', 'Весь_концерт_вертикально.mp4|Увесь_концерт_вертикально.mp4|Whole_concert_vertical.mp4', '2 часа, звук — только крик соседа|2 години, звук — лише крик сусіда|2 hours, all you hear is the person next to them', 4000, '🎤'],
  ]],
  ['bankshots', [P], 'Скрины банка|Скріни банку|Bank screenshots', [
    ['photo', 'Перевод_за_аренду.png|Переказ_за_оренду.png|Rent_transfer.png', 'Скрин перевода за аренду — «на всякий»|Скрин переказу за оренду — «про всяк випадок»|A rent transfer screenshot — “just in case”', 0.3, '💸'],
    ['photo', 'Кэшбэк_за_месяц.png|Кешбек_за_місяць.png|Monthly_cashback.png', 'Кэшбэк: 1,2 $. Праздник.|Кешбек: 1,2 $. Свято.|Cashback: $1.20. Party time.', 0.3, '🎉'],
  ]],
  ['astro2', [P, TB], 'Гороскопы|Гороскопи|Horoscopes', [
    ['doc', 'Натальная_карта.pdf|Натальна_карта.pdf|Natal_chart.pdf', 'Луна в Скорпионе — поэтому и кредиты|Місяць у Скорпіоні — тому й кредити|Moon in Scorpio — that explains the loans', 1],
    ['photo', 'Совместимость_с_бывшим.png|Сумісність_із_колишнім.png|Compatibility_with_ex.png', '97 %. Не помогло.|97 %. Не допомогло.|97%. Didn’t help.', 0.4, '♒'],
  ]],
  ['bizplan', [LP, U], 'Бизнес|Бізнес|Business', [
    ['doc', 'Бизнес-план_кофейни.docx|Бізнес-план_кавʼярні.docx|Coffee_shop_plan.docx', 'Окупаемость: «через пару месяцев»|Окупність: «за пару місяців»|Payback: “in a couple of months”', 0.6],
    ['photo', 'Логотип_v9.ai|Логотип_v9.ai|Logo_v9.ai', 'Чашка, а в ней — сердце, а в нём — ещё чашка|Чашка, у ній — серце, а в ньому — ще чашка|A cup with a heart with another cup inside', 3, '☕'],
    ['doc', 'Конкуренты.xlsx|Конкуренти.xlsx|Competitors.xlsx', 'В радиусе 100 метров — 6 кофеен|У радіусі 100 метрів — 6 кавʼярень|Six coffee shops within 100 metres', 0.1],
  ]],
  ['ebooks', [TB, LP, U], 'Книги|Книжки|Books', [
    ['archive', 'Библиотека (4 200 книг)|Бібліотека (4 200 книжок)|Library (4,200 books)', 'Прочитано три|Прочитано три|Three have been read', 3800],
    ['doc', 'Как_перестать_откладывать.pdf|Як_перестати_відкладати.pdf|How_to_stop_procrastinating.pdf', 'Открыт 14 раз, прочитано 2 страницы|Відкрито 14 разів, прочитано 2 сторінки|Opened 14 times, 2 pages read', 4],
  ]],
  ['moving', [P, LP], 'Переезд|Переїзд|Moving', [
    ['doc', 'Опись_коробок.xlsx|Опис_коробок.xlsx|Box_list.xlsx', 'Коробка 17: «разное» (там всё)|Коробка 17: «різне» (там усе)|Box 17: “misc” (everything is in it)', 0.1],
    ['photo', 'Счётчики_при_выезде.jpg|Лічильники_при_виїзді.jpg|Meters_on_moving_out.jpg', 'Фото счётчиков для хозяина квартиры|Фото лічильників для власника квартири|Meter readings for the landlord', 2, '🔢'],
  ]],
  ['scans', [O, LP], 'Сканы|Скани|Scans', [
    ['archive', 'Скан_001…Скан_214.pdf|Скан_001…Скан_214.pdf|Scan_001…Scan_214.pdf', 'Никто не знает, что там|Ніхто не знає, що там|Nobody knows what’s in them', 400],
    ['doc', 'Доверенность.pdf|Довіреність.pdf|Power_of_attorney.pdf', 'Доверенность на продажу машины|Довіреність на продаж машини|A power of attorney to sell a car', 0.6],
  ]],
  ['neighbours', [P], 'Чат дома|Чат будинку|Building chat', [
    ['text', 'Чат дома.txt|Чат будинку.txt|Building_chat.txt', '1 400 непрочитанных: «КТО ОПЯТЬ СВЕРЛИТ»|1 400 непрочитаних: «ХТО ЗНОВУ СВЕРДЛИТЬ»|1,400 unread: “WHO IS DRILLING AGAIN”'],
    ['photo', 'Мусор_у_лифта.jpg|Сміття_біля_ліфта.jpg|Rubbish_by_the_lift.jpg', 'Пакет мусора у лифта — «узнайте своё»|Пакет сміття біля ліфта — «впізнайте своє»|A bin bag by the lift — “claim yours”', 1.5, '🗑'],
    ['doc', 'Голосование_за_шлагбаум.pdf|Голосування_за_шлагбаум.pdf|Barrier_vote.pdf', 'За — 12, против — 1 (тот, кто паркуется на газоне)|За — 12, проти — 1 (той, хто паркується на газоні)|For: 12. Against: 1 (the one parking on the grass)', 0.2],
  ]],
  ['wedplan', [P, LP], 'Свадьба (план)|Весілля (план)|Wedding (plan)', [
    ['doc', 'Гости_рассадка.xlsx|Гості_розсадка.xlsx|Seating_plan.xlsx', 'Стол 4: «родственники, которые не разговаривают»|Стіл 4: «родичі, які не розмовляють»|Table 4: “relatives who don’t speak”', 0.1],
    ['doc', 'Бюджет_свадьбы.xlsx|Бюджет_весілля.xlsx|Wedding_budget.xlsx', 'Колонка «окупится подарками» — оптимистичная|Колонка «окупиться подарунками» — оптимістична|Column “covered by gifts” — optimistic', 0.1],
  ]],
  ['hobbyradio', [LP, U], 'Радио|Радіо|Radio', [
    ['doc', 'Частоты.txt|Частоти.txt|Frequencies.txt', 'Такси, аэропорт и «какие‑то цифры по ночам»|Таксі, аеропорт і «якісь цифри вночі»|Taxis, the airport and “some numbers at night”', 0.01],
    ['audio', 'Номерная_станция.wav|Номерна_станція.wav|Numbers_station.wav', 'Женский голос читает цифры по-немецки|Жіночий голос читає цифри німецькою|A woman’s voice reading numbers in German', 8],
  ]],
  ['cctvhome', [N, H], 'Камера у двери|Камера біля дверей|Door camera', [
    ['video', 'Курьер_кидает_посылку.mp4|Курʼєр_кидає_посилку.mp4|Courier_throws_parcel.mp4', 'Посылка «Хрупкое» летит через забор|Посилка «Крихке» летить через паркан|A “Fragile” parcel flies over the fence', 30, '📦'],
    ['video', 'Ночной_гость.mp4|Нічний_гість.mp4|Night_visitor.mp4', 'Ёж ест кошачий корм. Каждую ночь.|Їжак їсть котячий корм. Щоночі.|A hedgehog eats the cat food. Every night.', 40, '🦔'],
  ]],
];

// ---------------------------------------------------------------- one-time finds
// act kinds: give (honest, small reward + XP), cash (plain money), risky (more money, a chance of a fine),
// luck (may pay or not), buy (pay → get an item worth a bit more), scam (pay → nothing), drop, fix (repairs the
// device itself), find (a free item, if lucky)
const A = (id, label, kind, lo = 0, hi = 0, o = {}) => ({ id, label, kind, lo, hi, ...o });
const DROP = A('drop', '🗑 Удалить|🗑 Видалити|🗑 Delete', 'drop');
const RAW = [
  ['refund', '🧾', [P, LP], 0.012, ['doc', 'Возврат_налога_одобрен.pdf|Повернення_податку_схвалено.pdf|Tax_refund_approved.pdf', 'Налоговая одобрила возврат за лечение. В заявлении — реквизиты владельца.|Податкова схвалила повернення за лікування. У заяві — реквізити власника.|The tax office approved a medical refund. The owner’s bank details are in the form.'],
    [A('owner', '📬 Сообщить владельцу|📬 Повідомити власника|📬 Tell the owner', 'give', 20, 60, { ok: 'Владелец не знал о возврате — отблагодарил: +{usd}|Власник не знав про повернення — віддячив: +{usd}|The owner didn’t know about it and thanked you: +{usd}' }),
      A('swap', '💳 Подменить реквизиты на свои|💳 Підмінити реквізити на свої|💳 Swap in your own details', 'risky', 150, 400, { risk: 0.6, crime: 'fraud' })]],
  ['parking', '🅿️', [P], 0.012, ['photo', 'Абонемент_парковки_QR.png|Абонемент_парковки_QR.png|Parking_pass_QR.png', 'Месячный абонемент парковки ТЦ, осталось 18 дней|Місячний абонемент парковки ТЦ, лишилося 18 днів|A monthly mall parking pass, 18 days left'],
    [A('sell', '🅿️ Продать абонемент|🅿️ Продати абонемент|🅿️ Sell the pass', 'cash', 8, 25)]],
  ['cinema', '🎬', [P, TB], 0.014, ['doc', 'Билеты_в_кино_2шт.pdf|Квитки_в_кіно_2шт.pdf|Cinema_tickets_x2.pdf', 'Два билета на вечерний сеанс|Два квитки на вечірній сеанс|Two tickets for an evening show'],
    [A('sell', '🎬 Продать у кассы|🎬 Продати біля каси|🎬 Sell them at the box office', 'luck', 5, 14, { ok: 0.6, bad: 'Сеанс уже прошёл — билеты пропали|Сеанс уже минув — квитки пропали|The show was yesterday — the tickets are worthless' })]],
  ['vip', '🎤', [P, LP], 0.01, ['doc', 'Билеты_VIP_концерт.pdf|Квитки_VIP_концерт.pdf|VIP_concert_tickets.pdf', '2 VIP‑билета, концерт через неделю|2 VIP‑квитки, концерт за тиждень|Two VIP tickets, the gig is next week'],
    [A('sell', '🎟 Продать на перепродаже|🎟 Продати на перепродажі|🎟 Resell them', 'luck', 60, 180, { ok: 0.55, bad: 'Владелец сдал билеты — QR недействителен|Власник здав квитки — QR недійсний|The owner refunded them — the QR is dead' }),
      A('owner', '📬 Вернуть владельцу|📬 Повернути власнику|📬 Return them', 'give', 15, 40)]],
  ['miles', '✈️', [P, LP], 0.009, ['photo', 'Мили_авиакомпании.png|Милі_авіакомпанії.png|Airline_miles.png', 'Скрин: 48 000 миль и логин в подписи|Скрин: 48 000 миль і логін у підписі|Screenshot: 48,000 miles, login in the caption'],
    [A('sell', '✈️ Продать мили|✈️ Продати милі|✈️ Sell the miles', 'risky', 40, 120, { risk: 0.35, crime: 'fraud', bad: 'Авиакомпания заблокировала аккаунт и подала жалобу. Штраф {usd}|Авіакомпанія заблокувала акаунт і подала скаргу. Штраф {usd}|The airline froze the account and complained. Fine {usd}' }), DROP]],
  ['warranty', '🛡', [LP, P, TB], 0.014, ['doc', 'Расширенная_гарантия.pdf|Розширена_гарантія.pdf|Extended_warranty.pdf', 'Гарантия ещё на 2 года — на это самое устройство|Гарантія ще на 2 роки — на цей самий пристрій|Two more years of warranty — on this very device'],
    [A('use', '🛠 Сдать по гарантии|🛠 Здати за гарантією|🛠 Use the warranty', 'fix', 12, 25)]],
  ['food50', '🍔', [P], 0.016, ['photo', 'Промокод_доставки.png|Промокод_доставки.png|Delivery_promo.png', 'Промокод −50 % на доставку еды|Промокод −50 % на доставку їжі|A 50% off food delivery code'],
    [A('use', '🍔 Использовать|🍔 Використати|🍔 Use it', 'cash', 3, 10, { ok: 'Обед за полцены — сэкономили {usd}|Обід за пів ціни — заощадили {usd}|Half-price lunch — saved {usd}' })]],
  ['steamcode', '🕹', [LP, CON], 0.012, ['text', 'Код_пополнения_Steem.txt|Код_поповнення_Steem.txt|Steem_wallet_code.txt', 'Код на 20 $. Неизвестно, активирован ли.|Код на 20 $. Невідомо, чи активований.|A $20 code. Nobody knows if it was used.'],
    [A('use', '🕹 Активировать|🕹 Активувати|🕹 Redeem', 'luck', 10, 20, { ok: 0.5 })]],
  ['walletdat', '🪙', [LP, U, H], 0.004, ['archive', 'wallet.dat (2013)|wallet.dat (2013)|wallet.dat (2013)', 'Файл старого криптокошелька. Пароль неизвестен.|Файл старого криптогаманця. Пароль невідомий.|An old crypto wallet file. Password unknown.'],
    [A('brute', '🔓 Отдать на подбор пароля (половина — сервису)|🔓 Віддати на підбір пароля (половина — сервісу)|🔓 Send it for cracking (half to the service)', 'luck', 300, 3000, { ok: 0.12, bad: 'Пароль не подобрали. Кошелёк так и остался закрытым.|Пароль не підібрали. Гаманець так і лишився закритим.|No luck cracking it. The wallet stays locked.' })]],
  ['bonds', '📜', [O, S, LP], 0.008, ['doc', 'Облигации_сканы.pdf|Облігації_скани.pdf|Bond_scans.pdf', 'Сканы облигаций на предъявителя. Оригиналы — у владельца.|Скани облігацій на предʼявника. Оригінали — у власника.|Scans of bearer bonds. The originals are with the owner.'],
    [A('owner', '📬 Предупредить владельца|📬 Попередити власника|📬 Warn the owner', 'give', 30, 90)]],
  ['prince', '📨', [P, LP], 0.015, ['text', 'Письмо_о_наследстве.txt|Лист_про_спадок.txt|Inheritance_letter.txt', '«Вы наследник принца. Оплатите пошлину — и 4,5 млн $ ваши»|«Ви спадкоємець принца. Сплатіть мито — і 4,5 млн $ ваші»|“You are a prince’s heir. Pay the fee and $4.5M is yours”'],
    [A('pay', '💸 Оплатить «пошлину»|💸 Сплатити «мито»|💸 Pay the “fee”', 'scam', 40, 120, { bad: 'Никакого наследства, конечно. −{usd}|Ніякого спадку, звісно. −{usd}|No inheritance, of course. −{usd}' }), DROP]],
  ['iphonewin', '🎉', [P], 0.016, ['photo', 'Вы_выиграли.png|Ви_виграли.png|You_won.png', '«Вы выиграли телефон! Оплатите только доставку»|«Ви виграли телефон! Сплатіть лише доставку»|“You won a phone! Just pay for delivery”'],
    [A('pay', '📦 Оплатить доставку|📦 Сплатити доставку|📦 Pay for delivery', 'scam', 10, 30), DROP]],
  ['remotejob', '💼', [P, LP], 0.012, ['text', 'Оффер_удалёнка.txt|Офер_віддалено.txt|Remote_offer.txt', '«3000 $ в неделю, нужен только страховой депозит»|«3000 $ на тиждень, потрібен лише страховий депозит»|“$3,000 a week, just a small insurance deposit”'],
    [A('pay', '💸 Внести депозит|💸 Внести депозит|💸 Pay the deposit', 'scam', 50, 150), DROP]],
  ['lostwallet', '👛', [P], 0.012, ['photo', 'Найденный_кошелёк.jpg|Знайдений_гаманець.jpg|Found_wallet.jpg', 'Фото найденного кошелька с правами — владелец хотел вернуть, но не успел|Фото знайденого гаманця з правами — власник хотів повернути, але не встиг|A photo of a found wallet with a licence — the owner meant to return it'],
    [A('owner', '👛 Найти хозяина кошелька|👛 Знайти власника гаманця|👛 Find the wallet’s owner', 'give', 20, 70, { ok: 'Хозяин кошелька нашёлся и перевёл {usd} на кофе|Власник гаманця знайшовся й переказав {usd} на каву|The wallet’s owner sent {usd} for a coffee' })]],
  ['lostdog', '🐕', [P, TB], 0.012, ['photo', 'Пропала_собака.jpg|Зникла_собака.jpg|Lost_dog.jpg', 'Объявление «Пропала собака», а рядом — фото этой собаки во дворе владельца устройства|Оголошення «Зникла собака», а поруч — фото цього пса у дворі власника пристрою|A “Lost dog” poster, and a photo of that same dog in this device owner’s yard'],
    [A('call', '📞 Позвонить хозяевам собаки|📞 Подзвонити господарям собаки|📞 Call the dog’s family', 'give', 50, 200, { ok: 'Собака вернулась домой! Вознаграждение +{usd}|Собака повернулася додому! Винагорода +{usd}|The dog is home! Reward +{usd}' })]],
  ['beachring', '💍', [P, C, CAM], 0.009, ['photo', 'Кольцо_на_пляже.jpg|Каблучка_на_пляжі.jpg|Ring_on_the_beach.jpg', 'Фото кольца и подпись «надо найти хозяйку»|Фото каблучки й підпис «треба знайти власницю»|A ring and a note: “must find the owner”'],
    [A('post', '📢 Найти хозяйку через соцсети|📢 Знайти власницю через соцмережі|📢 Find her online', 'give', 40, 150)]],
  ['iou', '🧾', [LP, O], 0.009, ['doc', 'Расписка.pdf|Розписка.pdf|IOU.pdf', 'Расписка: Петров должен 2 000 $ до прошлого года|Розписка: Петров винен 2 000 $ до минулого року|IOU: Petrov owes $2,000, due last year'],
    [A('sell', '📞 Продать долг коллекторам|📞 Продати борг колекторам|📞 Sell the debt to collectors', 'risky', 60, 200, { risk: 0.25, crime: 'fraud' }), DROP]],
  ['pawnticket', '🎫', [P], 0.01, ['photo', 'Залоговый_билет.jpg|Заставний_квиток.jpg|Pawn_ticket.jpg', 'Золотая цепь в залоге, срок выкупа — завтра|Золотий ланцюжок у заставі, термін викупу — завтра|A gold chain in pawn, redeemable until tomorrow'],
    [A('buy', '💍 Выкупить цепь|💍 Викупити ланцюжок|💍 Redeem the chain', 'buy', 120, 300, { cats: ['jewelry'] }), DROP]],
  ['storagebox', '📦', [LP, P], 0.009, ['doc', 'Договор_бокса_хранения.pdf|Договір_боксу_зберігання.pdf|Storage_unit_contract.pdf', 'Бокс на складе: оплата просрочена, содержимое уйдёт с молотка|Бокс на складі: оплату прострочено, вміст піде з молотка|A storage unit in arrears; the contents go to auction'],
    [A('buy', '📦 Купить содержимое бокса|📦 Купити вміст боксу|📦 Buy the unit’s contents', 'buy', 80, 400, { cats: ['electronics', 'instruments', 'antiques', 'toys', 'bikes'] }), DROP]],
  ['estate', '🏚', [LP, O], 0.008, ['doc', 'Опись_имущества.pdf|Опис_майна.pdf|Estate_inventory.pdf', 'Распродажа имущества пожилой пары — по ценам из описи|Розпродаж майна літньої пари — за цінами з опису|An estate sale at inventory prices'],
    [A('buy', '🏺 Купить вещь по описи|🏺 Купити річ за описом|🏺 Buy an item at list price', 'buy', 100, 500, { cats: ['antiques', 'art', 'watches'] }), DROP]],
  ['customs', '🛃', [O, LP], 0.008, ['doc', 'Невостребованные_посылки.xlsx|Незатребувані_посилки.xlsx|Unclaimed_parcels.xlsx', 'Таможня распродаёт невостребованные посылки|Митниця розпродає незатребувані посилки|Customs is selling unclaimed parcels'],
    [A('buy', '📦 Купить посылку|📦 Купити посилку|📦 Buy a parcel', 'buy', 60, 250, { cats: ['phones', 'electronics', 'accessories'] }), DROP]],
  ['pallet', '🛒', [LP, O], 0.008, ['doc', 'Паллета_возвратов_счёт.pdf|Палета_повернень_рахунок.pdf|Returns_pallet_invoice.pdf', 'Паллета возвратов маркетплейса — для своих по себестоимости|Палета повернень маркетплейсу — для своїх за собівартістю|A marketplace returns pallet, at cost for insiders'],
    [A('buy', '🛒 Забрать паллету|🛒 Забрати палету|🛒 Take the pallet', 'buy', 150, 600, { cats: ['electronics', 'accessories', 'consoles'] }), DROP]],
  ['salvagecar', '🚗', [LP, O], 0.005, ['doc', 'Лот_машина_после_страховой.pdf|Лот_машина_після_страхової.pdf|Salvage_car_lot.pdf', 'Машина после страхового случая: документы и цена «для своих»|Машина після страхового випадку: документи й ціна «для своїх»|An insurance write-off at an insider price'],
    [A('buy', '🚗 Выкупить машину|🚗 Викупити машину|🚗 Buy the car', 'buy', 900, 3000, { cats: ['cars'] }), DROP]],
  ['invoice', '🧾', [LP], 0.01, ['doc', 'Неоплаченный_счёт.pdf|Неоплачений_рахунок.pdf|Unpaid_invoice.pdf', 'Счёт клиенту на 400 $ за сайт — так и не оплачен|Рахунок клієнту на 400 $ за сайт — так і не сплачений|A $400 invoice for a website — never paid'],
    [A('collect', '📧 Написать клиенту от имени владельца|📧 Написати клієнту від імені власника|📧 Email the client as the owner', 'risky', 100, 400, { risk: 0.4, crime: 'fraud' }),
      A('owner', '📬 Отдать владельцу|📬 Віддати власнику|📬 Give it to the owner', 'give', 20, 60)]],
  ['domain', '🌐', [LP, S], 0.008, ['text', 'Регистратор_доменов.txt|Реєстратор_доменів.txt|Domain_registrar.txt', 'Доступ к короткому домену мебельной фирмы|Доступ до короткого домену меблевої фірми|Access to a furniture firm’s short domain'],
    [A('sell', '🌐 Продать домен|🌐 Продати домен|🌐 Sell the domain', 'risky', 80, 300, { risk: 0.3, crime: 'cyber' }), A('owner', '📬 Вернуть фирме|📬 Повернути фірмі|📬 Return it to the firm', 'give', 20, 50)]],
  ['insta', '📸', [P], 0.009, ['text', 'Инста_48к_пароль.txt|Інста_48к_пароль.txt|Insta_48k_password.txt', 'Пароль от аккаунта на 48 тыс. подписчиков|Пароль від акаунта на 48 тис. підписників|Password to a 48k-follower account'],
    [A('sell', '💰 Продать аккаунт|💰 Продати акаунт|💰 Sell the account', 'risky', 100, 350, { risk: 0.4, crime: 'cyber' }), A('owner', '🔐 Предупредить владельца|🔐 Попередити власника|🔐 Warn the owner', 'give', 15, 40)]],
  ['ytchannel', '▶️', [LP], 0.007, ['text', 'Доступ_к_каналу.txt|Доступ_до_каналу.txt|Channel_access.txt', 'Логин от канала на 120 тыс. подписчиков|Логін від каналу на 120 тис. підписників|A login for a 120k-subscriber channel'],
    [A('sell', '💰 Продать канал|💰 Продати канал|💰 Sell the channel', 'risky', 200, 600, { risk: 0.45, crime: 'cyber' }), A('owner', '📬 Вернуть доступ владельцу|📬 Повернути доступ власнику|📬 Give it back', 'give', 30, 80)]],
  ['examleak', '📝', [LP, U], 0.008, ['doc', 'Ответы_на_экзамен.pdf|Відповіді_на_іспит.pdf|Exam_answers.pdf', 'Ответы на выпускной экзамен — до начала ещё неделя|Відповіді на випускний іспит — до початку ще тиждень|Answers to the final exam — a week before it starts'],
    [A('sell', '📤 Продать школьникам|📤 Продати школярам|📤 Sell them to students', 'risky', 40, 150, { risk: 0.5, crime: 'leak' }), A('report', '🚓 Сообщить о сливе|🚓 Повідомити про злив|🚓 Report the leak', 'give', 20, 50)]],
  ['cakerecipe', '🍰', [LP, U], 0.008, ['doc', 'Рецепт_фирменного_торта.docx|Рецепт_фірмового_торта.docx|Signature_cake_recipe.docx', 'Секретный рецепт торта известной кондитерской|Секретний рецепт торта відомої кондитерської|A famous bakery’s secret cake recipe'],
    [A('sell', '🍰 Продать конкурентам|🍰 Продати конкурентам|🍰 Sell to rivals', 'risky', 50, 200, { risk: 0.3, crime: 'leak' }), A('owner', '📬 Вернуть кондитерской|📬 Повернути кондитерській|📬 Return it to the bakery', 'give', 20, 60)]],
  ['blueprint', '📐', [O, S, LP], 0.006, ['doc', 'Чертежи_прототипа.dwg|Креслення_прототипу.dwg|Prototype_drawings.dwg', 'Чертежи изобретения, патент ещё на рассмотрении|Креслення винаходу, патент ще на розгляді|Drawings of an invention, patent pending'],
    [A('sell', '🕵️ Продать конкурентам|🕵️ Продати конкурентам|🕵️ Sell to competitors', 'risky', 200, 800, { risk: 0.45, crime: 'leak' }), A('owner', '📬 Вернуть изобретателю|📬 Повернути винахідникові|📬 Return to the inventor', 'give', 50, 150)]],
  ['clients', '📇', [O, S], 0.008, ['doc', 'База_клиентов_автосалона.xlsx|База_клієнтів_автосалону.xlsx|Car_dealer_clients.xlsx', '12 000 номеров с марками машин|12 000 номерів із марками машин|12,000 phone numbers with car makes'],
    [A('sell', '💰 Продать базу|💰 Продати базу|💰 Sell the database', 'risky', 150, 500, { risk: 0.5, crime: 'leak' }), DROP]],
  ['ufo', '🛸', [P, D, C, CAM], 0.01, ['video', 'Огни_над_полем_03-12.MP4|Вогні_над_полем_03-12.MP4|Lights_over_field_03-12.MP4', 'Три огня висят над полем и резко уходят вверх|Три вогні висять над полем і різко йдуть угору|Three lights hover over a field and shoot upward'],
    [A('tv', '📺 Продать телеканалу|📺 Продати телеканалу|📺 Sell to a TV channel', 'luck', 30, 300, { ok: 0.5, bad: 'Эксперты сказали — китайские фонарики. Не купили.|Експерти сказали — китайські ліхтарики. Не купили.|Experts said: sky lanterns. No sale.' })]],
  ['ghostpic', '👻', [P, C, CAM], 0.01, ['photo', 'Силуэт_в_окне.jpg|Силует_у_вікні.jpg|Figure_in_window.jpg', 'Силуэт в окне дома, который пустует 20 лет|Силует у вікні будинку, що пустує 20 років|A figure in the window of a house empty for 20 years'],
    [A('blog', '📼 Продать блогеру|📼 Продати блогеру|📼 Sell to a blogger', 'cash', 20, 90), DROP]],
  ['celeb', '⭐', [P, C, CAM], 0.008, ['photo', 'Звезда_без_грима.jpg|Зірка_без_гриму.jpg|Celeb_no_makeup.jpg', 'Известная певица в спортивках в очереди за шаурмой|Відома співачка у спортивках у черзі за шаурмою|A famous singer in trackies queueing for shawarma'],
    [A('tabloid', '📰 Продать таблоиду|📰 Продати таблоїду|📰 Sell to a tabloid', 'risky', 80, 300, { risk: 0.2, crime: 'leak' }), DROP]],
  ['hitrun', '🚗', [DC], 0.03, ['video', 'ДТП_виновник_скрылся.MP4|ДТП_винуватець_утік.MP4|Hit_and_run.MP4', 'Видно номер машины, которая сбила самокатчика и уехала|Видно номер машини, що збила самокатника й поїхала|You can read the plate of a car that hit a scooter rider and drove off'],
    [A('police', '🚓 Отдать полиции|🚓 Віддати поліції|🚓 Give it to the police', 'give', 30, 120), A('sell', '💰 Продать виновнику|💰 Продати винуватцю|💰 Sell it to the driver', 'risky', 150, 500, { risk: 0.35, crime: 'fraud' })]],
  ['scratch', '🅿️', [DC], 0.03, ['video', 'Царапина_на_парковке.MP4|Подряпина_на_парковці.MP4|Car_park_scratch.MP4', 'Соседняя машина цепляет дверью и уезжает|Сусідня машина чіпляє дверима й їде|The next car dings the door and drives off'],
    [A('owner', '📬 Отдать владельцу для страховой|📬 Віддати власнику для страхової|📬 Give it to the owner for insurance', 'give', 20, 80)]],
  ['roadrage', '🤬', [DC], 0.03, ['video', 'Драка_на_светофоре.MP4|Бійка_на_світлофорі.MP4|Fight_at_lights.MP4', 'Два водителя дерутся зонтиками|Два водії бʼються парасольками|Two drivers fighting with umbrellas'],
    [A('news', '📰 Продать новостям|📰 Продати новинам|📰 Sell to the news', 'luck', 20, 120, { ok: 0.6 })]],
  ['meteor', '☄️', [DC, D], 0.02, ['video', 'Метеор_над_трассой.MP4|Метеор_над_трасою.MP4|Meteor_over_road.MP4', 'Яркая вспышка — ночь на секунду становится днём|Яскравий спалах — ніч на секунду стає днем|A bright flash turns night into day for a second'],
    [A('tv', '📺 Продать телеканалу|📺 Продати телеканалу|📺 Sell to TV', 'cash', 40, 200)]],
  ['pool', '🏊', [D], 0.025, ['photo', 'Облёт_крыши.jpg|Обліт_даху.jpg|Roof_flyover.jpg', 'Видно, что сосед строит бассейн без разрешения|Видно, що сусід будує басейн без дозволу|A neighbour building a pool without a permit'],
    [A('report', '🏛 Сообщить в архитектуру|🏛 Повідомити в архітектуру|🏛 Report it', 'give', 10, 40), A('hush', '🤫 Предложить соседу «молчание»|🤫 Запропонувати сусідові «мовчання»|🤫 Offer the neighbour “silence”', 'risky', 100, 300, { risk: 0.5, crime: 'fraud' })]],
  ['lostdrone', '🌳', [D], 0.03, ['photo', 'Последний_кадр.jpg|Останній_кадр.jpg|Last_frame.jpg', 'Последний кадр перед падением: чужой дрон висит на дереве у реки|Останній кадр перед падінням: чужий дрон висить на дереві біля річки|Last frame before the crash: another drone stuck in a tree by the river'],
    [A('go', '🌳 Сходить и снять с дерева|🌳 Сходити й зняти з дерева|🌳 Go and get it down', 'find', 150, 700, { chance: 0.45, models: (m) => m.art?.t === 'drone', bad: 'Дрона там уже нет — кто‑то снял раньше|Дрона там уже немає — хтось зняв раніше|The drone is gone — someone got there first' })]],
  ['bannedacc', '🎮', [CON], 0.03, ['text', 'Аккаунт_с_играми.txt|Акаунт_з_іграми.txt|Account_with_games.txt', 'Аккаунт с 60 играми — но с пометкой «бан за читы»|Акаунт із 60 іграми — але з позначкою «бан за чити»|An account with 60 games, flagged “banned for cheating”'],
    [A('sell', '💰 Продать как есть|💰 Продати як є|💰 Sell as is', 'luck', 5, 20, { ok: 0.5 }), DROP]],
  ['rareskin', '🏆', [CON, LP], 0.02, ['game', 'Сохранение_с_редким_скином.sav|Збереження_з_рідкісним_скіном.sav|Save_with_rare_skin.sav', 'Сохранение с редким скином, который больше не выдают|Збереження з рідкісним скіном, який більше не видають|A save with a skin they no longer give out'],
    [A('sell', '💰 Продать коллекционеру|💰 Продати колекціонеру|💰 Sell to a collector', 'cash', 20, 90)]],
  ['betakey', '🔑', [CON, LP], 0.02, ['text', 'Ключ_закрытой_беты.txt|Ключ_закритої_бети.txt|Closed_beta_key.txt', 'Ключ к закрытой бете ожидаемой игры|Ключ до закритої бети очікуваної гри|A closed-beta key for a hyped game'],
    [A('sell', '💰 Продать ключ|💰 Продати ключ|💰 Sell the key', 'cash', 10, 60)]],
  ['demo96', '🎸', ['cassette', 'cd', 'dvd', 'vhs'], 0.05, ['audio', 'Демо_группы_1996|Демо_гурту_1996|Band_demo_1996', 'Гаражная группа, 4 песни. Вокалист очень похож на одного знаменитого…|Гаражний гурт, 4 пісні. Вокаліст дуже схожий на одного відомого…|A garage band, 4 songs. The singer sounds a lot like someone famous…'],
    [A('sell', '💿 Предложить коллекционерам|💿 Запропонувати колекціонерам|💿 Offer to collectors', 'luck', 50, 600, { ok: 0.2, bad: 'Не тот вокалист. Записи никому не нужны.|Не той вокаліст. Записи нікому не потрібні.|Wrong singer. Nobody wants the tape.' })]],
  ['lostepisode', '📼', ['vhs'], 0.05, ['video', 'Пропавший_выпуск_1993|Зниклий_випуск_1993|Lost_episode_1993', 'Выпуск передачи, которого нет даже в архиве телеканала|Випуск передачі, якого немає навіть в архіві телеканалу|An episode missing even from the channel’s archive'],
    [A('sell', '📺 Продать телеканалу|📺 Продати телеканалу|📺 Sell to the channel', 'luck', 100, 800, { ok: 0.25, bad: 'Канал сказал, что выпуск у них есть. Не купили.|Канал сказав, що випуск у них є. Не купили.|The channel says they have it. No sale.' })]],
  ['floppygame', '💾', ['floppy'], 0.05, ['game', 'GAME.EXE (1997)|GAME.EXE (1997)|GAME.EXE (1997)', 'Неизданная игра 1997 года от местной студии|Невидана гра 1997 року від місцевої студії|An unreleased 1997 game by a local studio'],
    [A('archive', '🏛 Предложить архивистам игр|🏛 Запропонувати архівістам ігор|🏛 Offer to game archivists', 'luck', 80, 1200, { ok: 0.15, bad: 'Дискета не читается до конца. Жаль.|Дискета не читається до кінця. Шкода.|The floppy won’t read to the end. Shame.' })]],
  ['licdisc', '💿', ['cd'], 0.05, ['exe', 'Лицензия_1С_с_ключом|Ліцензія_1С_з_ключем|Accounting_suite_licence', 'Лицензионный диск бухгалтерской программы с ключом|Ліцензійний диск бухгалтерської програми з ключем|A licensed accounting software disc with its key'],
    [A('sell', '💰 Продать ключ бухгалтеру|💰 Продати ключ бухгалтеру|💰 Sell the key', 'cash', 10, 40)]],
  ['unreleased', '🎵', ['ipod', LP], 0.02, ['music', 'Неизданные_демо (8 треков)|Невидані_демо (8 треків)|Unreleased_demos (8 tracks)', 'Демо известного рэпера, которые так и не вышли|Демо відомого репера, які так і не вийшли|A famous rapper’s demos that never came out'],
    [A('sell', '💰 Слить фанатам|💰 Злити фанатам|💰 Leak to fans', 'risky', 150, 600, { risk: 0.4, crime: 'leak' }), A('label', '📬 Вернуть лейблу|📬 Повернути лейблу|📬 Return to the label', 'give', 50, 200)]],
  ['bribe', '🎙', ['dictaphone', P], 0.02, ['audio', 'Запись_в_кабинете.m4a|Запис_у_кабінеті.m4a|Office_recording.m4a', 'Чиновник называет сумму «за ускорение» и пересчитывает купюры|Чиновник називає суму «за прискорення» й перераховує купюри|An official names his price “to speed things up” and counts notes'],
    [A('press', '📰 Отдать журналистам|📰 Віддати журналістам|📰 Give it to journalists', 'give', 100, 300), A('black', '💰 Шантажировать чиновника|💰 Шантажувати чиновника|💰 Blackmail the official', 'risky', 400, 1200, { risk: 0.6, crime: 'fraud' })]],
  ['will', '📜', ['dictaphone'], 0.04, ['audio', 'Слова_деда.m4a|Слова_діда.m4a|Grandads_words.m4a', 'Дед вслух говорит, кому что оставить. Семья, похоже, не слышала.|Дід уголос каже, кому що залишити. Родина, схоже, не чула.|Grandad says out loud who gets what. The family probably never heard it.'],
    [A('family', '👪 Передать семье|👪 Передати родині|👪 Give it to the family', 'give', 40, 150)]],
  ['bizbackup', '💼', [N], 0.04, ['archive', 'Бэкап_бухгалтерии_фирмы.zip|Бекап_бухгалтерії_фірми.zip|Company_books_backup.zip', 'Бухгалтерия фирмы, которая «внезапно закрылась» вчера|Бухгалтерія фірми, що «раптово закрилася» вчора|The books of a firm that “suddenly closed” yesterday'],
    [A('tax', '🏛 Отдать налоговой|🏛 Віддати податковій|🏛 Give it to the tax office', 'give', 80, 250), A('sell', '💰 Продать бывшему директору|💰 Продати колишньому директору|💰 Sell it to the ex-director', 'risky', 200, 600, { risk: 0.4, crime: 'fraud' })]],
  ['safecode', '🔐', [O], 0.04, ['text', 'код_сейфа.txt|код_сейфа.txt|safe_code.txt', 'Сейф в кабинете директора: 4‑8‑15‑16|Сейф у кабінеті директора: 4‑8‑15‑16|The director’s safe: 4-8-15-16'],
    [A('warn', '📬 Сообщить фирме о дыре|📬 Повідомити фірму про діру|📬 Tell the firm about the hole', 'give', 30, 100), DROP]],
  ['staffgifts', '🎁', [O], 0.04, ['doc', 'Подарочные_карты_сотрудникам.pdf|Подарункові_картки_працівникам.pdf|Staff_gift_cards.pdf', '12 подарочных карт к празднику, коды открыты|12 подарункових карток до свята, коди відкриті|12 holiday gift cards with visible codes'],
    [A('use', '🎁 Попробовать коды|🎁 Спробувати коди|🎁 Try the codes', 'luck', 20, 100, { ok: 0.5 })]],
  ['kiddonate', '🧸', [TB], 0.03, ['photo', 'Чек_доната.png|Чек_донату.png|Donation_receipt.png', 'Ребёнок купил игровой валюты на 300 $|Дитина купила ігрової валюти на 300 $|A kid bought $300 of in-game currency'],
    [A('help', '📧 Помочь родителям вернуть деньги|📧 Допомогти батькам повернути гроші|📧 Help the parents get a refund', 'give', 15, 40)]],
  ['keyphoto', '🔑', [P], 0.012, ['photo', 'Ключ_и_адрес.jpg|Ключ_і_адреса.jpg|Key_and_address.jpg', 'Фото ключа от квартиры и бирка с адресом|Фото ключа від квартири й бирка з адресою|A flat key and a tag with the address'],
    [A('warn', '📬 Предупредить владельца|📬 Попередити власника|📬 Warn the owner', 'give', 10, 40), DROP]],
  ['stamps', '📮', [LP, U, S], 0.008, ['photo', 'Марки_для_оценщика.jpg|Марки_для_оцінювача.jpg|Stamps_for_appraiser.jpg', 'Альбом марок дедушки — внук продаёт оптом|Альбом марок дідуся — онук продає оптом|Grandad’s stamp album — the grandson sells it in bulk'],
    [A('buy', '📮 Купить альбом|📮 Купити альбом|📮 Buy the album', 'buy', 100, 400, { cats: ['collectibles'] }), DROP]],
  ['hoard', '🪙', [P, C, CAM], 0.008, ['photo', 'Клад_монет.jpg|Скарб_монет.jpg|Coin_hoard.jpg', 'Горшок монет из лесу и металлоискатель рядом|Горщик монет із лісу й металошукач поруч|A pot of coins from the woods, a metal detector nearby'],
    [A('buy', '🪙 Купить пару монет|🪙 Купити кілька монет|🪙 Buy a couple of coins', 'buy', 60, 200, { cats: ['collectibles'] }), A('report', '🏛 Сообщить археологам|🏛 Повідомити археологам|🏛 Tell archaeologists', 'give', 20, 60)]],
  ['vinylsale', '💿', [LP, U], 0.008, ['doc', 'Пластинки_на_продажу.xlsx|Платівки_на_продаж.xlsx|Records_for_sale.xlsx', 'Дед переезжает и продаёт пластинки «по рублю»|Дід переїжджає й продає платівки «за копійки»|Grandad is moving and selling records for pennies'],
    [A('buy', '💿 Выкупить пластинку|💿 Викупити платівку|💿 Buy a record', 'buy', 40, 200, { models: (m) => m.art?.t === 'vinyl' }), DROP]],
  ['sneakbot', '👟', [LP], 0.008, ['exe', 'drop_bot.exe|drop_bot.exe|drop_bot.exe', 'Бот для дропов кроссовок с рабочей подпиской|Бот для дропів кросівок із робочою підпискою|A sneaker drop bot with a live subscription'],
    [A('run', '🤖 Запустить на ближайшем дропе|🤖 Запустити на найближчому дропі|🤖 Run it on the next drop', 'buy', 120, 260, { cats: ['sneakers'] })]],
  ['nftape', '🖼', [LP, P], 0.01, ['text', 'NFT_кошелёк.txt|NFT_гаманець.txt|NFT_wallet.txt', 'Доступ к кошельку с NFT‑обезьяной|Доступ до гаманця з NFT‑мавпою|Access to a wallet holding an NFT ape'],
    [A('sell', '🖼 Продать обезьяну|🖼 Продати мавпу|🖼 Sell the ape', 'luck', 5, 800, { ok: 0.2, bad: 'Обезьяна стоит 3 доллара. Рынок NFT умер.|Мавпа коштує 3 долари. Ринок NFT помер.|The ape is worth $3. The NFT market is dead.' })]],
  ['goldbar', '🥇', [P], 0.012, ['photo', 'Слиток_по_дешёвке.jpg|Злиток_дешево.jpg|Cheap_gold_bar.jpg', 'Слиток «999,9» с чеком — продают за полцены|Злиток «999,9» з чеком — продають за пів ціни|A “999.9” bar with a receipt — half price'],
    [A('buy', '🥇 Купить «по дешёвке»|🥇 Купити «задешево»|🥇 Buy it “cheap”', 'scam', 200, 400, { bad: 'Позолоченный вольфрам. −{usd}|Позолочений вольфрам. −{usd}|Gold-plated tungsten. −{usd}' }), DROP]],
  ['fakerent', '🏠', [P, LP], 0.01, ['text', 'Объявление_о_сдаче.txt|Оголошення_про_оренду.txt|Rental_ad.txt', 'Одна и та же квартира сдана 9 людям сразу — с одинаковой предоплатой|Одна й та сама квартира здана 9 людям одразу — з однаковою передоплатою|The same flat rented to nine people at once, same deposit'],
    [A('report', '🚓 Сообщить в полицию|🚓 Повідомити поліцію|🚓 Report to police', 'give', 20, 70)]],
  ['thesis', '🎓', [LP, U], 0.01, ['doc', 'Заказ_диплом_50%.docx|Замовлення_диплом_50%.docx|Thesis_order_50pct.docx', 'Чужой заказ: диплом написан на 90 %, остаток оплаты — после сдачи|Чуже замовлення: диплом написаний на 90 %, решта оплати — після здачі|Someone’s order: a thesis 90% done, the rest paid on delivery'],
    [A('do', '✍️ Дописать и сдать|✍️ Дописати й здати|✍️ Finish and deliver', 'cash', 60, 150)]],
  ['translation', '🌍', [LP], 0.008, ['doc', 'Перевод_книги_90%.docx|Переклад_книжки_90%.docx|Book_translation_90pct.docx', 'Перевод книги почти готов, переводчик пропал|Переклад книжки майже готовий, перекладач зник|A book translation, nearly done; the translator vanished'],
    [A('owner', '📬 Найти переводчика|📬 Знайти перекладача|📬 Find the translator', 'give', 30, 100)]],
];

const DEF = {
  give: 'Спасибо от владельца: +{usd}|Дякують: +{usd}|Thanks from the owner: +{usd}',
  cash: '+{usd}|+{usd}|+{usd}',
  riskOk: 'Прошло гладко: +{usd}|Минуло гладко: +{usd}|It went smoothly: +{usd}',
  riskBad: 'Вас вычислили. Штраф {usd}|Вас вирахували. Штраф {usd}|They traced it to you. Fine {usd}',
  luckOk: 'Повезло: +{usd}!|Пощастило: +{usd}!|Lucky: +{usd}!',
  luckBad: 'Не вышло — ничего не заработали|Не вийшло — нічого не заробили|No luck — nothing earned',
  buy: '{item} — в инвентаре|{item} — в інвентарі|{item} is in your inventory',
  scam: 'Это был развод. −{usd}|Це був розвод. −{usd}|It was a scam. −{usd}',
  drop: 'Удалено.|Видалено.|Deleted.',
  fix: 'Сервис починил устройство бесплатно: состояние +{n} %|Сервіс полагодив пристрій безкоштовно: стан +{n} %|The service fixed the device for free: condition +{n}%',
  find: 'Нашли: {item}!|Знайшли: {item}!|Found: {item}!',
};
const fill = (s, v) => tx(s).replace('{usd}', v.usd != null ? fmt(v.usd) : '').replace('{item}', v.item || '').replace('{n}', v.n ?? '');

// builds the extra makers, pools and loot; h = { giftWorth, short, itemTitle } from files_extra.js
export function moreContent(h) {
  const makers = (ctx) => {
    const { r, f } = ctx;
    const out = {};
    for (const [key, , folder, files] of FOLDERS) {
      out[key] = () => [tx(folder), r.sample(files, Math.min(files.length, r.int(2, 4))).map(([type, nm, text, size, emo]) => {
        const sz = size ?? +(r.float(0.01, 2)).toFixed(2);
        const o = {};
        if (emo && (type === 'photo' || type === 'video')) o.scene = [emo, ...t3(text)];
        else if (text) o.text = tx(text);
        if (type === 'video') o.dur = `${r.int(0, 12)}:${pad(r.int(0, 59), 2)}`;
        return f(tx(nm), type, sz, o);
      })];
    }
    return out;
  };
  const pools = {};
  for (const [key, kinds] of FOLDERS) for (const k of kinds) (pools[k] ||= []).push(key);

  const loot = RAW.map(([key, ic, kinds, p, [ftype, fname, ftext], acts]) => ({
    key: 'm_' + key, kinds, p, ic, personal: ftype === 'text' && /пароль|логин|доступ/i.test(fname),
    roll: (r) => ({ seed: r.int(1, 1e9), u: Object.fromEntries(acts.map((a) => [a.id, a.kind === 'fix' ? r.int(a.lo, a.hi) : Math.round(r.float(a.lo, a.hi))])), ok: Object.fromEntries(acts.map((a) => [a.id, r.chance(a.ok ?? a.chance ?? (a.kind === 'risky' ? 1 - (a.risk ?? 0.3) : 1))])) }),
    file: () => [tx(fname), ftype, tx(ftext)],
    acts: (d) => acts.map((a) => {
      const u = d.u[a.id];
      const money = ['give', 'cash', 'risky'].includes(a.kind) ? ` · ~${fmt(u)}` : ['buy', 'scam'].includes(a.kind) ? ` · ${fmt(u)}` : a.kind === 'luck' ? ' · ?' : '';
      return [a.id, tx(a.label) + money, a.kind === 'risky' || a.kind === 'scam' ? 'red' : ''];
    }),
    act: (it, d, id) => {
      const a = acts.find((x) => x.id === id); if (!a) return null;
      const u = d.u[id], ok = d.ok[id];
      const why = tx(a.label).replace(/^\S+\s/, '');
      switch (a.kind) {
        case 'give': earn(u, 'other', why); addXP(20); stat('goodDeeds'); return { msg: fill(a.ok || DEF.give, { usd: u }), cls: 'g' };
        case 'cash': earn(u, 'other', why); return { msg: fill(a.ok || DEF.cash, { usd: u }), cls: 'g' };
        case 'risky': {
          if (!ok) { const fine = Math.round(u * 2.5); policeFine(a.crime || 'fraud', fine, why); return { msg: fill(a.bad || DEF.riskBad, { usd: fine }), cls: 'r' }; }
          earn(u, 'other', why); return { msg: fill(a.okMsg || DEF.riskOk, { usd: u }), cls: 'g' };
        }
        case 'luck':
          if (!ok) return { msg: fill(a.bad || DEF.luckBad, {}), cls: '' };
          earn(u, 'other', why); return { msg: fill(DEF.luckOk, { usd: u }), cls: 'g' };
        case 'buy': {
          if (!spend(u, 'other', why)) return h.short(u);
          const models = a.models ? MODELS.filter(a.models) : null;
          const x = h.giftWorth(d.seed, { ...(a.cats ? { cats: a.cats } : {}), ...(models?.length ? { models } : {}), cond: 60 }, u * 1.05, u * 1.22, u);
          return { msg: fill(DEF.buy, { item: h.itemTitle(x) }), cls: 'g' };
        }
        case 'scam':
          if (!spend(u, 'other', why)) return h.short(u);
          return { msg: fill(a.bad || DEF.scam, { usd: u }), cls: 'r' };
        case 'fix': {
          it.cond = Math.min(100, (it.cond ?? 70) + u);
          if (it.defects?.length) it.defects.splice(0, 1);
          return { msg: fill(DEF.fix, { n: u }), cls: 'g' };
        }
        case 'find': {
          if (!ok) return { msg: fill(a.bad || DEF.luckBad, {}), cls: '' };
          const models = a.models ? MODELS.filter(a.models) : null;
          const x = h.giftWorth(d.seed, { ...(a.cats ? { cats: a.cats } : {}), ...(models?.length ? { models } : {}), worn: true }, a.lo, a.hi, 0);
          return { msg: fill(DEF.find, { item: h.itemTitle(x) }), cls: 'g' };
        }
        default: return { msg: fill(DEF.drop, {}), cls: '' };
      }
    },
  }));
  return { makers, pools, loot };
}
export const MORE_COUNTS = { folders: FOLDERS.length, finds: RAW.length };
