import { SpecialDate, WeekStartDay } from '../types/calendar';
import { SUPPORTED_LOCALES } from '../constants/calendarPresets';

export interface CalendarDayCell {
  day: number | null;
  dateKey: string; // "M-D" e.g. "0-1" for Jan 1
  isCurrentMonth: boolean;
  specialDate?: SpecialDate;
  isWeekend: boolean;
}

export interface MonthData {
  monthIndex: number;
  monthName: string;
  year: number;
  weekdayHeaders: string[];
  weeks: CalendarDayCell[][];
}

interface LocaleDictionary {
  monthsLong: string[];
  monthsShort: string[];
  weekdaysSunFirst: string[];
}

// Curated native-script month & weekday dictionaries for all 17 supported calendar languages
const LOCALE_DICTIONARIES: Record<string, LocaleDictionary> = {
  'eu-ES': {
    monthsLong: ['Urtarrila', 'Otsaila', 'Martxoa', 'Apirila', 'Maiatza', 'Ekaina', 'Uztaila', 'Abuztua', 'Iraila', 'Urria', 'Azaroa', 'Abendua'],
    monthsShort: ['Urt', 'Ots', 'Mar', 'Api', 'Mai', 'Eka', 'Uzt', 'Abu', 'Ira', 'Urr', 'Aza', 'Abe'],
    weekdaysSunFirst: ['Ig', 'Al', 'Ar', 'Az', 'Og', 'Or', 'Lr'],
  },
  'ca-ES': {
    monthsLong: ['Gener', 'Febrer', 'Març', 'Abril', 'Maig', 'Juny', 'Juliol', 'Agost', 'Setembre', 'Octubre', 'Novembre', 'Desembre'],
    monthsShort: ['Gen', 'Feb', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Des'],
    weekdaysSunFirst: ['Dg', 'Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds'],
  },
  'zh-CN': {
    monthsLong: ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
    monthsShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    weekdaysSunFirst: ['日', '一', '二', '三', '四', '五', '六'],
  },
  'nl-NL': {
    monthsLong: ['Januari', 'Februari', 'Maart', 'April', 'Mei', 'Juni', 'Juli', 'Augustus', 'September', 'Oktober', 'November', 'December'],
    monthsShort: ['Jan', 'Feb', 'Mrt', 'Apr', 'Mei', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'],
    weekdaysSunFirst: ['Z', 'M', 'D', 'W', 'D', 'V', 'Z'],
  },
  'en-US': {
    monthsLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    weekdaysSunFirst: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  },
  'fr-FR': {
    monthsLong: ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'],
    monthsShort: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
    weekdaysSunFirst: ['D', 'L', 'M', 'M', 'J', 'V', 'S'],
  },
  'de-DE': {
    monthsLong: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    monthsShort: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    weekdaysSunFirst: ['S', 'M', 'D', 'M', 'D', 'F', 'S'],
  },
  'el-GR': {
    monthsLong: ['Ιανουάριος', 'Φεβρουάριος', 'Μάρτιος', 'Απρίλιος', 'Μάιος', 'Ιούνιος', 'Ιούλιος', 'Αύγουστος', 'Σεπτέμβριος', 'Οκτώβριος', 'Νοέμβριος', 'Δεκέμβριος'],
    monthsShort: ['Ιαν', 'Φεβ', 'Μάρ', 'Απρ', 'Μάι', 'Ιούν', 'Ιούλ', 'Αύγ', 'Σεπ', 'Οκτ', 'Νοέ', 'Δεκ'],
    weekdaysSunFirst: ['Κ', 'Δ', 'Τ', 'Τ', 'Π', 'Π', 'Σ'],
  },
  'hi-IN': {
    monthsLong: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    monthsShort: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
    weekdaysSunFirst: ['र', 'सो', 'मं', 'बु', 'गु', 'शु', 'श'],
  },
  'id-ID': {
    monthsLong: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
    weekdaysSunFirst: ['M', 'S', 'S', 'R', 'K', 'J', 'S'],
  },
  'it-IT': {
    monthsLong: ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'],
    monthsShort: ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'],
    weekdaysSunFirst: ['D', 'L', 'M', 'M', 'G', 'V', 'S'],
  },
  'ja-JP': {
    monthsLong: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    monthsShort: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
    weekdaysSunFirst: ['日', '月', '火', '水', '木', '金', '土'],
  },
  'ko-KR': {
    monthsLong: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    monthsShort: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
    weekdaysSunFirst: ['일', '월', '화', '수', '목', '금', '토'],
  },
  'pt-PT': {
    monthsLong: ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'],
    monthsShort: ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'],
    weekdaysSunFirst: ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'],
  },
  'ru-RU': {
    monthsLong: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
    monthsShort: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
    weekdaysSunFirst: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  },
  'es-ES': {
    monthsLong: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
    monthsShort: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
    weekdaysSunFirst: ['D', 'L', 'M', 'X', 'J', 'V', 'S'],
  },
  'tr-TR': {
    monthsLong: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
    monthsShort: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
    weekdaysSunFirst: ['P', 'P', 'S', 'Ç', 'P', 'C', 'C'],
  },
};

export function getLocaleDisplayName(code: string): string {
  return SUPPORTED_LOCALES.find((l) => l.code === code)?.name || 'English';
}

/**
 * Returns localized month name in the selected language's native script
 */
export function getMonthName(year: number, monthIndex: number, locale: string, format: 'long' | 'short' = 'long'): string {
  const dict = LOCALE_DICTIONARIES[locale];
  if (dict) {
    return format === 'short' ? (dict.monthsShort[monthIndex] || '') : (dict.monthsLong[monthIndex] || '');
  }
  try {
    const date = new Date(Date.UTC(year, monthIndex, 1));
    return new Intl.DateTimeFormat(locale, { month: format, timeZone: 'UTC' }).format(date);
  } catch {
    return LOCALE_DICTIONARIES['en-US'].monthsLong[monthIndex] || '';
  }
}

/**
 * Returns localized weekday abbreviations in the selected language's native script based on weekStart (0 = Sunday, 1 = Monday).
 */
export function getWeekdayNames(locale: string, weekStart: WeekStartDay, format: 'narrow' | 'short' = 'short'): string[] {
  const dict = LOCALE_DICTIONARIES[locale];
  if (dict) {
    const sunFirst = dict.weekdaysSunFirst;
    return weekStart === 1 ? [...sunFirst.slice(1), sunFirst[0]] : sunFirst;
  }
  try {
    const fmt = new Intl.DateTimeFormat(locale, { weekday: format, timeZone: 'UTC' });
    const baseDay = weekStart === 1 ? 5 : 4;
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 0, baseDay + i));
      return fmt.format(d);
    });
  } catch {
    const fallback = LOCALE_DICTIONARIES['en-US'].weekdaysSunFirst;
    return weekStart === 1 ? [...fallback.slice(1), fallback[0]] : fallback;
  }
}

/**
 * Calculates complete calendar grid for a given year and month with 100% mathematical accuracy.
 */
export function getMonthCalendarData(
  year: number,
  monthIndex: number,
  locale: string,
  weekStart: WeekStartDay,
  specialDates: SpecialDate[] = [],
  weekdayFormat: 'narrow' | 'short' = 'short'
): MonthData {
  const monthName = getMonthName(year, monthIndex, locale, 'long');
  const weekdayHeaders = getWeekdayNames(locale, weekStart, weekdayFormat);

  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const totalDays = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  const rawDayOfWeek = firstDay.getUTCDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const offset = weekStart === 1 ? (rawDayOfWeek + 6) % 7 : rawDayOfWeek;

  const totalCellsNeeded = offset + totalDays;
  const numRows = Math.ceil(totalCellsNeeded / 7);

  const specialMap = new Map<string, SpecialDate>();
  specialDates.forEach((sd) => {
    if (sd.month === monthIndex) {
      specialMap.set(`${sd.month}-${sd.day}`, sd);
    }
  });

  const weeks: CalendarDayCell[][] = [];

  for (let r = 0; r < numRows; r++) {
    const weekRow: CalendarDayCell[] = [];
    for (let c = 0; c < 7; c++) {
      const dayNum = r * 7 + c - offset + 1;
      const isWeekendCol = weekStart === 1 ? c === 5 || c === 6 : c === 0 || c === 6;

      if (dayNum > 0 && dayNum <= totalDays) {
        const dateKey = `${monthIndex}-${dayNum}`;
        weekRow.push({
          day: dayNum,
          dateKey,
          isCurrentMonth: true,
          specialDate: specialMap.get(dateKey),
          isWeekend: isWeekendCol,
        });
      } else {
        weekRow.push({
          day: null,
          dateKey: `empty-${r}-${c}`,
          isCurrentMonth: false,
          isWeekend: isWeekendCol,
        });
      }
    }
    weeks.push(weekRow);
  }

  return {
    monthIndex,
    monthName,
    year,
    weekdayHeaders,
    weeks,
  };
}

export interface ArrangementOption {
  value: 'auto' | 1 | 2 | 3 | 4 | 6;
  label: string;
}

export function getArrangementOptions(monthCount: number): ArrangementOption[] {
  if (monthCount <= 1) {
    return [{ value: 'auto', label: '1 × 1 (Single Month)' }];
  }
  if (monthCount === 2) {
    return [
      { value: 'auto', label: 'Auto' },
      { value: 2, label: '2 × 1 (Side by Side)' },
      { value: 1, label: '1 × 2 (Stacked)' },
    ];
  }
  if (monthCount === 3) {
    return [
      { value: 'auto', label: 'Auto' },
      { value: 3, label: '3 × 1 (Row)' },
      { value: 2, label: '2 Cols' },
      { value: 1, label: '1 × 3 (Stacked)' },
    ];
  }
  if (monthCount === 4) {
    return [
      { value: 'auto', label: 'Auto' },
      { value: 4, label: '4 × 1 (Row)' },
      { value: 2, label: '2 × 2 (Grid)' },
      { value: 1, label: '1 × 4 (Stacked)' },
    ];
  }
  if (monthCount <= 6) {
    return [
      { value: 'auto', label: 'Auto' },
      { value: 6, label: '6 × 1 (Row)' },
      { value: 3, label: '3 × 2 (Grid)' },
      { value: 2, label: '2 × 3 (Grid)' },
      { value: 1, label: '1 × 6 (Stacked)' },
    ];
  }
  return [
    { value: 'auto', label: 'Auto' },
    { value: 6, label: '6 × 2 (Wide)' },
    { value: 4, label: '4 × 3 (Classic)' },
    { value: 3, label: '3 × 4 (Tall)' },
    { value: 2, label: '2 × 6 (Column)' },
  ];
}
