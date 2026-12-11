import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ArrowLeft, CreditCard, Smartphone, Wallet, Plus } from 'lucide-react-native';

export default function PaymentMethodsScreen() {
  const router = useRouter();

  const paymentOptions = [
    { id: 'debit', title: 'Add Debit Card', icon: <CreditCard size={24} color={colors.textPrimary} /> },
    { id: 'credit', title: 'Add Credit Card', icon: <CreditCard size={24} color={colors.textPrimary} /> },
    { id: 'upi', title: 'Pay with UPI', icon: <Smartphone size={24} color={colors.textPrimary} /> },
    { id: 'wallet', title: 'Wallet', icon: <Wallet size={24} color={colors.textPrimary} /> },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Payment Methods</Text>
        <View style={{ width: 24 }} /> {/* Empty view for balance */}
      </View>

      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Add a new payment method</Text>
      
        {paymentOptions.map((option) => {
          const isCard = option.id === 'debit' || option.id === 'credit';
          return (
            <Pressable 
              key={option.id} 
              style={({ pressed }) => [
                styles.optionCard,
                pressed && styles.optionCardPressed
              ]}
              onPress={() => {
                if (isCard) {
                  router.push(`/profile/add-card?type=${option.id}`);
                }
              }}
            >
              <View style={styles.optionLeft}>
                <View style={styles.iconContainer}>
                  {option.icon}
                </View>
                <Text style={styles.optionTitle}>{option.title}</Text>
              </View>
              {isCard && <Plus size={20} color={colors.textSecondary} />}
            </Pressable>
          );
        })}
      </ScrollView>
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
    paddingBottom: 40,
    gap: 16,
  },
  sectionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 16,
    color: colors.textPrimary,
    marginBottom: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.cardAlt,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionCardPressed: {
    backgroundColor: colors.cardSurface,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.cardSurface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionTitle: {
    fontFamily: fonts.sora.semiBold,
    fontSize: 15,
    color: colors.textPrimary,
  },
});
