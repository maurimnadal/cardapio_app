import { useMemo, useRef, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfMonth,
  startOfWeek,
  subMonths
} from "date-fns";
import { ptBR } from "date-fns/locale";

import { PrimaryButton } from "../components/PrimaryButton";
import { ScreenHeader } from "../components/ScreenHeader";
import { TextField } from "../components/TextField";
import { useAuth } from "../contexts/AuthContext";
import { useMenus } from "../contexts/MenuContext";
import { colors, radii, spacing } from "../theme";
import { MealType, Menu } from "../types/models";
import { formatMenuDate } from "../utils/menu";

const mealTypes: MealType[] = ["Café da Manhã", "Almoço", "Jantar", "Lanche"];

function splitItems(value: string) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function ManagementScreen() {
  const { user } = useAuth();
  const { addMenu, deleteMenu, menus, updateMenu } = useMenus();
  const [selectedMenuId, setSelectedMenuId] = useState<string | null>(null);
  const [data, setData] = useState("");
  const [tipoRefeicao, setTipoRefeicao] = useState<MealType>("Almoço");
  const [itens, setItens] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const formRef = useRef<ScrollView>(null);

  const sortedMenus = useMemo(
    () =>
      [...menus].sort((a, b) => {
        const dateComparison = a.data.localeCompare(b.data);

        if (dateComparison !== 0) {
          return dateComparison;
        }

        return a.tipoRefeicao.localeCompare(b.tipoRefeicao);
      }),
    [menus]
  );

  const isServer = user?.tipo === "servidor";

  function clearForm(options?: { keepSuccess?: boolean }) {
    setSelectedMenuId(null);
    setData("");
    setTipoRefeicao("Almoço");
    setItens("");
    setError("");
    if (!options?.keepSuccess) {
      setSuccess("");
    }
    setShowDatePicker(false);
    setCalendarMonth(new Date());
  }

  function selectMenu(menu: Menu) {
    setSelectedMenuId(menu.id);
    setData(menu.data);
    setTipoRefeicao(menu.tipoRefeicao);
    setItens(menu.itens.join(", "));
    setError("");
    setSuccess("");
    setShowDatePicker(false);
    setCalendarMonth(parseISO(menu.data));

    setTimeout(() => {
      formRef.current?.scrollTo({ y: 0, animated: true });
    }, 100);
  }

  function validateForm() {
    const parsedItems = splitItems(itens);

    if (!data.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(data.trim())) {
      setError("Informe uma data válida.");
      setSuccess("");
      return null;
    }

    if (parsedItems.length === 0) {
      setError("Informe ao menos um item do cardápio, separado por vírgula.");
      setSuccess("");
      return null;
    }

    setError("");
    return {
      data: data.trim(),
      tipoRefeicao,
      itens: parsedItems
    };
  }

  function handleSave() {
    const payload = validateForm();

    if (!payload) {
      return;
    }

    if (selectedMenuId) {
      updateMenu(selectedMenuId, payload);
      setSuccess("Cardápio atualizado com sucesso.");
    } else {
      addMenu(payload);
      setSuccess("Cardápio incluído com sucesso.");
    }

    clearForm({ keepSuccess: true });
  }

  function handleDelete(menuId: string) {
    deleteMenu(menuId);
    setSuccess("Cardápio excluído com sucesso.");

    if (selectedMenuId === menuId) {
      clearForm();
    }
  }

  if (!isServer) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <ScreenHeader
            title="Gestão"
            subtitle="Esta área é exclusiva para usuários servidores."
          />
        </View>
      </SafeAreaView>
    );
  }

  function handleDateSelect(selectedDate: Date) {
    const normalizedDate = format(selectedDate, "yyyy-MM-dd");
    setData(normalizedDate);
    setCalendarMonth(selectedDate);
    setShowDatePicker(false);
    setError("");
  }

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(calendarMonth), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(calendarMonth), { weekStartsOn: 0 });

    return eachDayOfInterval({ start, end });
  }, [calendarMonth]);

  const selectedDateValue = data && /^\d{4}-\d{2}-\d{2}$/.test(data) ? parseISO(data) : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        ref={formRef}
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          title="Gestão"
          subtitle="Inclua, mantenha e exclua cardápios do refeitório."
        />

        <View style={styles.formCard}>
          <View style={styles.dateFieldWrapper}>
            <TextField
              label="Data"
              onChangeText={setData}
              placeholder="YYYY-MM-DD"
              value={data}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                if (data && /^\d{4}-\d{2}-\d{2}$/.test(data)) {
                  setCalendarMonth(parseISO(data));
                }
                setShowDatePicker((current) => !current);
              }}
              style={styles.datePickerButton}
            >
              <Text style={styles.datePickerButtonText}>Escolher data</Text>
            </Pressable>
          </View>

          {showDatePicker ? (
            <View style={styles.calendarCard}>
              <View style={styles.calendarHeader}>
                <Pressable accessibilityRole="button" onPress={() => setCalendarMonth(subMonths(calendarMonth, 1))}>
                  <Text style={styles.calendarNav}>‹</Text>
                </Pressable>
                <Text style={styles.calendarTitle}>{format(calendarMonth, "MMMM yyyy", { locale: ptBR })}</Text>
                <Pressable accessibilityRole="button" onPress={() => setCalendarMonth(addMonths(calendarMonth, 1))}>
                  <Text style={styles.calendarNav}>›</Text>
                </Pressable>
              </View>

              <View style={styles.calendarWeekDays}>
                {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((day) => (
                  <Text key={day} style={styles.calendarWeekDay}>
                    {day}
                  </Text>
                ))}
              </View>

              <View style={styles.calendarGrid}>
                {calendarDays.map((day) => {
                  const isSelected = selectedDateValue ? isSameDay(day, selectedDateValue) : false;
                  const isCurrentMonth = isSameMonth(day, calendarMonth);

                  return (
                    <Pressable
                      accessibilityRole="button"
                      key={day.toISOString()}
                      onPress={() => handleDateSelect(day)}
                      style={[
                        styles.calendarDay,
                        !isCurrentMonth && styles.calendarDayMuted,
                        isSelected && styles.calendarDaySelected
                      ]}
                    >
                      <Text style={[styles.calendarDayText, isSelected && styles.calendarDayTextSelected]}>
                        {format(day, "d")}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}

          <Text style={styles.label}>Tipo de refeição</Text>
          <View style={styles.typeGrid}>
            {mealTypes.map((mealType) => (
              <Pressable
                accessibilityRole="button"
                key={mealType}
                onPress={() => setTipoRefeicao(mealType)}
                style={[styles.typeButton, tipoRefeicao === mealType && styles.typeButtonActive]}
              >
                <Text
                  style={[
                    styles.typeButtonText,
                    tipoRefeicao === mealType && styles.typeButtonTextActive
                  ]}
                >
                  {mealType}
                </Text>
              </Pressable>
            ))}
          </View>

          <TextField
            label="Itens"
            multiline
            onChangeText={setItens}
            placeholder="Arroz, Feijão, Salada"
            value={itens}
          />

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {success ? <Text style={styles.success}>{success}</Text> : null}

          <View style={styles.actions}>
            <PrimaryButton
              onPress={handleSave}
              title={selectedMenuId ? "Salvar alterações" : "Incluir cardápio"}
              style={styles.actionButton}
            />
            <PrimaryButton
              onPress={clearForm}
              title="Limpar"
              variant="secondary"
              style={styles.actionButton}
            />
          </View>
        </View>

        <FlatList
          data={sortedMenus}
          keyExtractor={(item) => item.id}
          scrollEnabled={false}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.menuRow}>
              <View style={styles.menuRowContent}>
                <Text style={styles.menuTitle}>{item.tipoRefeicao}</Text>
                <Text style={styles.menuDate}>{formatMenuDate(item.data)}</Text>
                <Text style={styles.menuItems}>{item.itens.join(", ")}</Text>
              </View>
              <View style={styles.rowActions}>
                <PrimaryButton onPress={() => selectMenu(item)} title="Editar" variant="secondary" />
                <PrimaryButton onPress={() => handleDelete(item.id)} title="Excluir" variant="danger" />
              </View>
            </View>
          )}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1
  },
  container: {
    padding: spacing.lg
  },
  formCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.md,
    marginBottom: spacing.lg,
    padding: spacing.md
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700"
  },
  typeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  typeButton: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  typeButtonActive: {
    backgroundColor: colors.primary
  },
  typeButtonText: {
    color: colors.primaryDark,
    fontWeight: "800"
  },
  typeButtonTextActive: {
    color: colors.surface
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    fontWeight: "700"
  },
  success: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700"
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  },
  actionButton: {
    flex: 1,
    minWidth: 150
  },
  dateFieldWrapper: {
    gap: spacing.sm
  },
  datePickerButton: {
    alignSelf: "flex-start",
    backgroundColor: colors.primarySoft,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm
  },
  datePickerButtonText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "700"
  },
  calendarCard: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.md
  },
  calendarHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between"
  },
  calendarNav: {
    color: colors.primaryDark,
    fontSize: 22,
    fontWeight: "800"
  },
  calendarTitle: {
    color: colors.primaryDark,
    fontSize: 15,
    fontWeight: "800",
    textTransform: "capitalize"
  },
  calendarWeekDays: {
    flexDirection: "row"
  },
  calendarWeekDay: {
    color: colors.muted,
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center"
  },
  calendarGrid: {
    flexDirection: "row",
    flexWrap: "wrap"
  },
  calendarDay: {
    alignItems: "center",
    aspectRatio: 1,
    borderRadius: 999,
    flexBasis: `${100 / 7}%`,
    justifyContent: "center",
    paddingVertical: spacing.xs
  },
  calendarDayMuted: {
    opacity: 0.4
  },
  calendarDaySelected: {
    backgroundColor: colors.primary
  },
  calendarDayText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700"
  },
  calendarDayTextSelected: {
    color: colors.surface
  },
  list: {
    gap: spacing.md
  },
  menuRow: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.md,
    padding: spacing.md
  },
  menuRowContent: {
    gap: spacing.xs
  },
  menuTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800"
  },
  menuDate: {
    color: colors.muted,
    fontSize: 14,
    textTransform: "capitalize"
  },
  menuItems: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20
  },
  rowActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm
  }
});
