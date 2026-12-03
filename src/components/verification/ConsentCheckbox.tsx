import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";

interface ConsentCheckboxProps {
  checked: boolean;
  onChange: (value: boolean) => void;
}

export function ConsentCheckbox({ checked, onChange }: ConsentCheckboxProps) {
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
        Autorizo a análise do nome e do e-mail informados no cadastro para
        aprovação da conta, conforme a Política de Privacidade.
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
    color: "#444",
    lineHeight: 18,
  },
});