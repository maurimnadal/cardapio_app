import {
  addDays,
  endOfDay,
  format,
  isSameDay,
  isWithinInterval,
  parseISO,
  startOfDay
} from "date-fns";
import { ptBR } from "date-fns/locale";

import { Menu } from "../types/models";

const mealOrder = ["Café da Manhã", "Almoço", "Jantar", "Lanche"];

export function getCurrentWeekMenus(allMenus: Menu[], referenceDate = new Date()) {
  const today = startOfDay(referenceDate);
  const start = today;
  const end = endOfDay(addDays(today, 7));

  return allMenus
    .filter((menu) => {
      const menuDate = parseISO(menu.data);
      return isWithinInterval(menuDate, { start, end });
    })
    .sort((a, b) => {
      const dateComparison = a.data.localeCompare(b.data);

      if (dateComparison !== 0) {
        return dateComparison;
      }

      return mealOrder.indexOf(a.tipoRefeicao) - mealOrder.indexOf(b.tipoRefeicao);
    });
}

export function isToday(menu: Menu, referenceDate = new Date()) {
  return isSameDay(parseISO(menu.data), referenceDate);
}

export function formatMenuDate(date: string) {
  return format(parseISO(date), "EEEE, dd/MM/yyyy", { locale: ptBR });
}

export function formatShareText(menu: Menu, sharedBy = "Usuário") {
  const items = menu.itens.map((item) => item).join("\n");
  const meal = menu.tipoRefeicao.toLowerCase();
  const dateLabel = formatShareDate(menu.data);

  return `${sharedBy} compartilhou com você o cardápio de ${meal} de ${dateLabel} no refeitório do IFRS:\n\n${items}`;
}

function formatShareDate(date: string) {
  const parsedDate = parseISO(date);
  const weekday = format(parsedDate, "EEEE", { locale: ptBR });
  const capitalizedWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const formattedDate = format(parsedDate, "dd/MM/yyyy");

  return `${capitalizedWeekday} dia ${formattedDate}`;
}
