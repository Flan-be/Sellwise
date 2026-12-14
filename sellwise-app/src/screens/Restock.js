import { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../AuthContext";
import { peso } from "../money";
import { colors } from "../theme";

const LABEL = { out: "Out of stock", low: "Low", soon: "Running out" };
const BADGE = { out: colors.danger, low: "#c27a2c", soon: colors.teal500 };
const FILTERS = [["all", "All"], ["out", "Out"], ["low", "Low"], ["soon", "Soon"]];

export default function Restock({ onBack }) {
  const { user } = useAuth();
  const [data, setData] = useState(undefined);   // undefined = loading, null = no summary yet
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    return onSnapshot(
      doc(db, "summaries", user.uid),
      (snap) => setData(snap.exists() ? snap.data() : null),
      (e) => setError(e.message),
    );
  }, [user.uid]);

  const all = data?.restock_all || [];
  const counts = useMemo(() => ({
    all: all.length,
    out: all.filter((i) => i.status === "out").length,
    low: all.filter((i) => i.status === "low").length,
    soon: all.filter((i) => i.status === "soon").length,
  }), [all]);
  const shown = filter === "all" ? all : all.filter((i) => i.status === filter);
  const estimate = shown.reduce((n, i) => n + i.suggested_qty * i.unit_cost_centavos, 0);

  if (error) return <Text style={s.error}>{error}</Text>;
  if (data === undefined) return <Text style={s.muted}>Loading…</Text>;
  if (data === null) return <Text style={s.muted}>No summary yet. Make sure the sync worker is running.</Text>;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.head}>
        <Pressable onPress={onBack}><Text style={s.link}>← Back</Text></Pressable>
        <Text style={s.title}>Restock</Text>
      </View>

      <View style={s.chips}>
        {FILTERS.map(([k, label]) => (
          <Pressable key={k} onPress={() => setFilter(k)} style={[s.chip, filter === k && s.chipOn]}>
            <Text style={[s.chipText, filter === k && s.chipTextOn]}>{label} {counts[k]}</Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={shown}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: 16, gap: 10 }}
        ListHeaderComponent={
          shown.length > 0 && (
            <Text style={s.muted}>Estimated cost to restock these: {peso(estimate)}</Text>
          )
        }
        ListEmptyComponent={<Text style={s.muted}>Everything is well stocked. 🎉</Text>}
        renderItem={({ item: i }) => (
          <View style={s.card}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.name}>{i.name}</Text>
              <Text style={s.muted}>{[i.sku, i.category].filter(Boolean).join(" · ")}</Text>
              <Text style={s.muted}>
                Sold {i.sold_in_window} in 30 days · {i.days_left != null ? `${i.days_left} days left` : "no recent sales"}
              </Text>
              <Text style={s.suggest}>
                Suggested order: {i.suggested_qty} (≈ {peso(i.suggested_qty * i.unit_cost_centavos)})
              </Text>
            </View>
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <Text style={s.stock}>{i.stock_quantity}</Text>
              <Text style={s.muted}>reorder at {i.reorder_level}</Text>
              <View style={[s.badge, { backgroundColor: BADGE[i.status] }]}>
                <Text style={s.badgeText}>{LABEL[i.status]}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between",
          paddingHorizontal: 16, paddingTop: 12 },
  link: { color: colors.teal700, fontWeight: "700", fontSize: 16 },
  title: { fontSize: 22, fontWeight: "800", color: colors.teal700 },
  chips: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingTop: 12 },
  chip: { borderWidth: 1, borderColor: colors.teal500, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12 },
  chipOn: { backgroundColor: colors.teal700, borderColor: colors.teal700 },
  chipText: { color: colors.teal700, fontWeight: "600", fontSize: 13 },
  chipTextOn: { color: colors.bg },
  card: { flexDirection: "row", gap: 12, backgroundColor: colors.white, borderWidth: 1,
          borderColor: colors.teal700, borderRadius: 20, padding: 14 },
  name: { fontSize: 16, fontWeight: "700", color: colors.teal900 },
  stock: { fontSize: 24, fontWeight: "800", color: colors.teal900 },
  suggest: { color: colors.teal900, fontWeight: "600", fontSize: 13, marginTop: 4 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  muted: { color: colors.teal500, fontSize: 13, padding: 2 },
  error: { color: colors.danger, padding: 16 },
});