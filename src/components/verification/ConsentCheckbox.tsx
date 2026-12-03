import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

interface ConsentCheckboxProps {
  checked: boolean;
  onChange: (value: boolean) => void;
  onOpenTerms: () => void;
}

export function ConsentCheckbox({
  checked,
  onChange,
  onOpenTerms,
}: ConsentCheckboxProps) {
  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[styles.checkbox, checked && styles.checkboxChecked]}
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked }}
      >
        {checked && <Text style={styles.checkmark}>✓</Text>}
      </TouchableOpacity>

      <Text style={styles.text}>
        Eu autorizo o uso das fotos com base nos{" "}
        <Text
          accessibilityRole="link"
          accessibilityLabel="Ler os Termos de Uso"
          onPress={onOpenTerms}
          style={styles.link}
        >
          Termos de Uso
        </Text>
        . As fotos serão acessadas somente pelos administradores responsáveis pela
        verificação e excluídas após a decisão.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginTop: 24,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: "#B00D58",
    alignItems: "center",
    justifyContent: "center",
  },
  checkboxChecked: {
    backgroundColor: "#B00D58",
  },
  checkmark: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "bold",
  },
  text: {
    flex: 1,
    fontSize: 13,
    color: "#DDDDDD",
    lineHeight: 18,
  },
  link: {
    color: "#F06BA6",
    fontWeight: "700",
    textDecorationLine: "underline",
  },
});