import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ArrowLeft, CreditCard } from 'lucide-react-native';

export default function AddCardScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams();
  
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  const title = type === 'credit' ? 'Add Credit Card' : 'Add Debit Card';

  const handleSave = () => {
    // In a real app, this would save the card securely
    router.back();
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>{title}</Text>
          <View style={{ width: 24 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.cardPreview}>
            <CreditCard size={48} color={colors.accentGreen} style={styles.cardIcon} />
            <Text style={styles.cardNumberPreview}>
              {cardNumber.length > 0 ? cardNumber.replace(/(\d{4})/g, '$1 ').trim() : 'XXXX XXXX XXXX XXXX'}
            </Text>
            <View style={styles.cardDetailsPreview}>
              <View>
                <Text style={styles.cardLabelPreview}>Expiry</Text>
                <Text style={styles.cardValuePreview}>{expiry || 'MM/YY'}</Text>
              </View>
              <View>
                <Text style={styles.cardLabelPreview}>CVV</Text>
                <Text style={styles.cardValuePreview}>{cvv ? '•••' : '***'}</Text>
              </View>
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={styles.label}>Card Number</Text>
            <TextInput
              style={styles.input}
              placeholder="0000 0000 0000 0000"
              placeholderTextColor={colors.textSecondary + '80'}
              keyboardType="number-pad"
              maxLength={16}
              value={cardNumber}
              onChangeText={setCardNumber}
            />
          </View>

          <View style={styles.rowGroup}>
            <View style={[styles.formGroup, { flex: 1 }]}>
              <Text style={styles.label}>Expiry Date</Text>
              <TextInput
                style={styles.input}
                placeholder="MM/YY"
                placeholderTextColor={colors.textSecondary + '80'}
                keyboardType="number-pad"
                maxLength={5}
                value={expiry}
                onChangeText={setExpiry}
              />
            </View>
            
            <View style={[styles.formGroup, { flex: 1 }]}>
              <Text style={styles.label}>CVV</Text>
              <TextInput
                style={styles.input}
                placeholder="123"
                placeholderTextColor={colors.textSecondary + '80'}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
                value={cvv}
                onChangeText={setCvv}
              />
            </View>
          </View>

          <Pressable 
            style={[
              styles.saveBtn,
              (!cardNumber || !expiry || !cvv) && styles.saveBtnDisabled
            ]}
            onPress={handleSave}
            disabled={!cardNumber || !expiry || !cvv}
          >
            <Text style={styles.saveBtnText}>Save Card</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontFamily: fonts.sora.bold,
    fontSize: 18,
    color: colors.textPrimary,
  },
  content: {
    padding: 20,
    gap: 20,
  },
  cardPreview: {
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  cardIcon: {
    marginBottom: 24,
  },
  cardNumberPreview: {
    fontFamily: fonts.jetBrains.bold,
    fontSize: 20,
    color: colors.textPrimary,
    letterSpacing: 2,
    marginBottom: 24,
  },
  cardDetailsPreview: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cardLabelPreview: {
    fontFamily: fonts.dmSans.regular,
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  cardValuePreview: {
    fontFamily: fonts.jetBrains.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  formGroup: {
    gap: 8,
  },
  rowGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  label: {
    fontFamily: fonts.dmSans.medium,
    fontSize: 14,
    color: colors.textPrimary,
  },
  input: {
    backgroundColor: colors.cardSurface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: fonts.dmSans.regular,
    fontSize: 15,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveBtn: {
    backgroundColor: colors.accentGreen,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 12,
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveBtnText: {
    fontFamily: fonts.sora.bold,
    fontSize: 16,
    color: colors.bgPrimary,
  },
});
