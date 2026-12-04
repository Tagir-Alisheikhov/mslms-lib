import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loadSettings } from "@/lib/settings";

export const LOCALES = [
  { code: "ru", label: "Русский", short: "RU" },
  { code: "ar", label: "العربية", short: "ع" },
  { code: "en", label: "English", short: "EN" },
];

const dict = {
  ru: {
    "brand.name": "Turāth",
    "brand.tagline": "Библиотека исламского наследия",
    "nav.home": "Главная",
    "nav.catalog": "Каталог",
    "nav.categories": "Категории",
    "nav.authors": "Авторы",
    "nav.audio": "Аудио",
    "nav.shelf": "Моя полка",
    "nav.admin": "Панель",
    "nav.signIn": "Войти",
    "nav.signOut": "Выйти",
    "nav.menu": "Меню",
    "search.placeholder": "Книга, автор, тема…",
    "home.hero.eyebrow": "Цифровая библиотека",
    "home.hero.title": "Наследие, открытое для чтения",
    "home.hero.subtitle":
      "Произведения, издания, рукописи и аудиолекции — с поиском по арабскому тексту, закладками и продолжением чтения с того места, где вы остановились.",
    "home.hero.cta": "Открыть каталог",
    "home.hero.secondary": "Как устроена библиотека",
    "home.stats.works": "произведений",
    "home.stats.authors": "авторов",
    "home.stats.editions": "изданий",
    "home.featured": "Избранное редакции",
    "home.newArrivals": "Новые поступления",
    "home.categories": "Разделы знания",
    "home.authors": "Учёные и авторы",
    "home.audio": "Аудиобиблиотека",
    "home.quote":
      "Книга — это собеседник, который не утомляет и не льстит, и учитель, который не устаёт повторять.",
    "home.quoteSource": "Из предисловия к каталогу",
    "home.viewAll": "Смотреть все",
    "work.addToShelf": "На полку",
    "work.onShelf": "На полке",
    "common.loading": "Загрузка…",
    "common.empty": "Пока ничего нет",
    "common.save": "Сохранить",
    "common.cancel": "Отмена",
    "common.delete": "Удалить",
    "common.edit": "Изменить",
    "common.create": "Создать",
    "common.search": "Искать",
    "common.all": "Все",
    "common.read": "Читать",
    "common.listen": "Слушать",
    "common.pages": "стр.",
    "common.language": "Язык",
    "common.theme": "Тема",
    "common.light": "Светлая",
    "common.dark": "Тёмная",
    "common.system": "Системная",
    "common.more": "Ещё",
    "common.back": "Назад",
    "common.open": "Открыть",
    "common.filters": "Фильтры",
    "common.sort": "Сортировка",
    "common.newest": "Сначала новые",
    "common.title": "Название",
    "common.close": "Закрыть",
    "footer.rights": "Все материалы публикуются в научных и образовательных целях.",
    "footer.sections": "Разделы",
    "footer.about": "О библиотеке",
  },
  ar: {
    "brand.name": "تُراث",
    "brand.tagline": "مكتبة التراث العلمي",
    "nav.home": "الرئيسية",
    "nav.catalog": "الفهرس",
    "nav.categories": "الأقسام",
    "nav.authors": "المؤلفون",
    "nav.audio": "الصوتيات",
    "nav.shelf": "رفّي",
    "nav.admin": "لوحة التحكم",
    "nav.signIn": "دخول",
    "nav.signOut": "خروج",
    "nav.menu": "القائمة",
    "search.placeholder": "كتاب، مؤلف، موضوع…",
    "home.hero.eyebrow": "مكتبة رقمية",
    "home.hero.title": "تراثٌ مفتوحٌ للقراءة",
    "home.hero.subtitle":
      "مصنّفات وطبعات ومخطوطات ومحاضرات صوتية، مع بحث في النص العربي، وعلامات مرجعية، ومتابعة القراءة من حيث توقّفت.",
    "home.hero.cta": "تصفّح الفهرس",
    "home.hero.secondary": "كيف تعمل المكتبة",
    "home.stats.works": "مصنّفًا",
    "home.stats.authors": "مؤلفًا",
    "home.stats.editions": "طبعة",
    "home.featured": "اختيار المحرّرين",
    "home.newArrivals": "أحدث الإضافات",
    "home.categories": "أبواب المعرفة",
    "home.authors": "العلماء والمؤلفون",
    "home.audio": "المكتبة الصوتية",
    "home.quote": "الكتاب جليسٌ لا يُملّ، ومعلّمٌ لا يَسأم التكرار.",
    "home.quoteSource": "من مقدّمة الفهرس",
    "home.viewAll": "عرض الكل",
    "work.addToShelf": "أضف إلى الرفّ",
    "work.onShelf": "في الرفّ",
    "common.loading": "جارٍ التحميل…",
    "common.empty": "لا يوجد شيء بعد",
    "common.save": "حفظ",
    "common.cancel": "إلغاء",
    "common.delete": "حذف",
    "common.edit": "تعديل",
    "common.create": "إنشاء",
    "common.search": "بحث",
    "common.all": "الكل",
    "common.read": "قراءة",
    "common.listen": "استماع",
    "common.pages": "صفحة",
    "common.language": "اللغة",
    "common.theme": "المظهر",
    "common.light": "فاتح",
    "common.dark": "داكن",
    "common.system": "النظام",
    "common.more": "المزيد",
    "common.back": "رجوع",
    "common.open": "فتح",
    "common.filters": "تصفية",
    "common.sort": "ترتيب",
    "common.newest": "الأحدث أولًا",
    "common.title": "العنوان",
    "common.close": "إغلاق",
    "footer.rights": "تُنشر جميع المواد لأغراض علمية وتعليمية.",
    "footer.sections": "الأقسام",
    "footer.about": "عن المكتبة",
  },
  en: {
    "brand.name": "Turāth",
    "brand.tagline": "Library of Islamic heritage",
    "nav.home": "Home",
    "nav.catalog": "Catalog",
    "nav.categories": "Categories",
    "nav.authors": "Authors",
    "nav.audio": "Audio",
    "nav.shelf": "My shelf",
    "nav.admin": "Admin",
    "nav.signIn": "Sign in",
    "nav.signOut": "Sign out",
    "nav.menu": "Menu",
    "search.placeholder": "Book, author, subject…",
    "home.hero.eyebrow": "Digital library",
    "home.hero.title": "Heritage open to reading",
    "home.hero.subtitle":
      "Works, editions, manuscripts and lecture audio, with Arabic-aware search, bookmarks, and reading that resumes exactly where you stopped.",
    "home.hero.cta": "Browse the catalog",
    "home.hero.secondary": "How the library works",
    "home.stats.works": "works",
    "home.stats.authors": "authors",
    "home.stats.editions": "editions",
    "home.featured": "Editors' selection",
    "home.newArrivals": "New arrivals",
    "home.categories": "Branches of knowledge",
    "home.authors": "Scholars and authors",
    "home.audio": "Audio library",
    "home.quote":
      "A book is a companion that never tires you and a teacher that never grows weary of repeating.",
    "home.quoteSource": "From the catalog's preface",
    "home.viewAll": "View all",
    "work.addToShelf": "Add to shelf",
    "work.onShelf": "On the shelf",
    "common.loading": "Loading…",
    "common.empty": "Nothing here yet",
    "common.save": "Save",
    "common.cancel": "Cancel",
    "common.delete": "Delete",
    "common.edit": "Edit",
    "common.create": "Create",
    "common.search": "Search",
    "common.all": "All",
    "common.read": "Read",
    "common.listen": "Listen",
    "common.pages": "pp.",
    "common.language": "Language",
    "common.theme": "Theme",
    "common.light": "Light",
    "common.dark": "Dark",
    "common.system": "System",
    "common.more": "More",
    "common.back": "Back",
    "common.open": "Open",
    "common.filters": "Filters",
    "common.sort": "Sort",
    "common.newest": "Newest first",
    "common.title": "Title",
    "common.close": "Close",
    "footer.rights": "All materials are published for scholarly and educational use.",
    "footer.sections": "Sections",
    "footer.about": "About the library",
  },
};

const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale, setLocale] = useState("ru");

  useEffect(() => {
    const saved = window.localStorage.getItem("library.locale");
    if (saved && dict[saved]) {
      setLocale(saved);
      return;
    }
    loadSettings().then((settings) => {
      const fallback = settings.default_language;
      if (fallback && dict[fallback]) setLocale(fallback);
    });
  }, []);

  useEffect(() => {
    window.localStorage.setItem("library.locale", locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
  }, [locale]);

  const value = useMemo(() => {
    const table = dict[locale] || dict.ru;
    return {
      locale,
      setLocale,
      dir: locale === "ar" ? "rtl" : "ltr",
      t: (key) => table[key] ?? dict.en[key] ?? key,
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return { locale: "ru", setLocale: () => {}, dir: "ltr", t: (key) => dict.ru[key] ?? key };
  }
  return ctx;
}