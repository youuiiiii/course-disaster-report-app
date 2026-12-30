import { Href, Link, Redirect, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import AppButton from "@/components/ui/AppButton";
import { useAuth } from "@/contexts/AuthContext";
import { colors } from "@/theme/colors";
import { useI18n } from "@/i18n";
import { radius } from "@/theme/layout";
import { showMessage } from "@/utils/dialog";

const HOME_ROUTE = "/(tabs)" as Href;
const LOGIN_ROUTE = "/login" as Href;
const PASSWORD_MIN_LENGTH = 8;

export default function RegisterScreen() {
  const router = useRouter();
  const { t } = useI18n();
  const { user, loading, register } = useAuth();

  // Navigation Steps:
  // 0: Onboarding intro slides
  // 1: Welcome/Landing Screen
  // 2: Name and email
  // 3: Create password
  // 4: Success page. Firebase sends a link to confirm the email address.
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const [activeSlide, setActiveSlide] = useState(0);

  const onboardingSlides = useMemo(() => [
    {
      title: t("onboarding.slide0.title"),
      description: t("onboarding.slide0.desc"),
      icon: "map-outline" as const,
    },
    {
      title: t("onboarding.slide1.title"),
      description: t("onboarding.slide1.desc"),
      icon: "call-outline" as const,
    },
    {
      title: t("onboarding.slide2.title"),
      description: t("onboarding.slide2.desc"),
      icon: "people-outline" as const,
    },
  ], [t]);

  // Form States
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Input Focus States
  const [nameFocused, setNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  // Password Visibility Toggle
  const [showPassword, setShowPassword] = useState(false);

  // Submit state
  const [submitting, setSubmitting] = useState(false);

  const handleValidateStep2 = () => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 3) {
      showMessage(t("auth.signUp"), t("auth.nameTooShort"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      showMessage(t("auth.signUp"), t("auth.emailInvalid"));
      return;
    }
    setStep(3);
  };

  const passwordLongEnough = password.length >= PASSWORD_MIN_LENGTH;

  // Redirect if logged in (only if not on the success page)
  if (!loading && user && step !== 4) {
    return <Redirect href={HOME_ROUTE} />;
  }

  // Submit registration (step 3 -> 4)
  const handleFinalSubmit = async () => {
    try {
      setSubmitting(true);
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();

      // Sign up inside Firebase Auth
      await register(cleanName, cleanEmail, password);
      
      setStep(4);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;

      console.error("Registration failed:", error);
      showMessage(
        t("auth.signUp"),
        code === "auth/email-already-in-use"
          ? t("auth.emailInUse")
          : t("auth.registerFailed")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleExploreApp = () => {
    router.replace(HOME_ROUTE);
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Step 0: Onboarding Slides */}
        {step === 0 && (
          <View style={styles.onboardingContainer}>
            <View style={styles.logoHeader}>
              <View style={styles.brandIconWrapper}>
                <Ionicons name="shield-checkmark" size={32} color={colors.textInverse} />
              </View>
              <Text style={styles.logoText}>SIGAP</Text>
            </View>

            <View style={styles.onboardingCard}>
              <View style={styles.onboardingIconOuter}>
                <Ionicons
                  name={onboardingSlides[activeSlide].icon}
                  size={52}
                  color={colors.primary}
                />
              </View>

              <Text style={styles.onboardingTitle}>
                {onboardingSlides[activeSlide].title}
              </Text>
              
              <Text style={styles.onboardingDesc}>
                {onboardingSlides[activeSlide].description}
              </Text>
            </View>

            <View style={styles.dotsRow}>
              {onboardingSlides.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    activeSlide === index && styles.activeDot,
                  ]}
                />
              ))}
            </View>

            <AppButton
              title={activeSlide === 2 ? t("onboarding.getStarted") : t("onboarding.continue")}
              size="lg"
              fullWidth
              onPress={() => {
                if (activeSlide < 2) {
                  setActiveSlide(activeSlide + 1);
                } else {
                  setStep(1);
                }
              }}
            />
          </View>
        )}

        {/* Step 1: Welcome/Landing Page */}
        {step === 1 && (
          <View style={styles.welcomeContainer}>
            <View style={styles.logoHeader}>
              <View style={styles.brandIconWrapperLarge}>
                <Ionicons name="shield-checkmark" size={48} color={colors.textInverse} />
              </View>
              <Text style={styles.logoTextLarge}>SIGAP</Text>
            </View>

            <View style={styles.welcomeBottom}>
              <Text style={styles.welcomeTextTitle}>{t("auth.welcomeTitle")}</Text>
              <Text style={styles.welcomeTextDesc}>
                {t("auth.welcomeDesc")}
              </Text>

              <AppButton
                title={t("auth.createAccount")}
                size="lg"
                fullWidth
                onPress={() => setStep(2)}
              />

              <View style={styles.welcomeFooter}>
                <Text style={styles.welcomeFooterText}>{t("auth.alreadyHaveAccount")}</Text>
                <Link href={LOGIN_ROUTE} asChild>
                  <Pressable accessibilityRole="link" hitSlop={8}>
                    <Text style={styles.welcomeFooterLink}> {t("auth.signIn")}</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        )}

        {/* Form Card for Step 2, 3, 4 */}
        {step >= 2 && step <= 4 && (
          <View style={styles.cardWrapper}>
            <View style={styles.logoHeader}>
              <View style={styles.brandIconWrapper}>
                <Ionicons name="shield-checkmark" size={32} color={colors.textInverse} />
              </View>
              <Text style={styles.logoText}>SIGAP</Text>
            </View>

            <View style={styles.formCard}>
              {/* Step 2: name and email */}
              {step === 2 && (
                <View>
                  <Text style={styles.title}>{t("auth.signUp")}</Text>
                  <Text style={styles.subtitle}>
                    {t("auth.signUpToSigap")}
                  </Text>

                  <View style={styles.form}>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>{t("auth.fullName")}</Text>
                      <View style={[
                        styles.inputWrapper,
                        nameFocused && styles.inputFocused,
                      ]}>
                        <Ionicons name="person-outline" size={20} color={colors.textSoft} style={styles.inputIcon} />
                        <TextInput
                          value={name}
                          onChangeText={setName}
                          accessibilityLabel={t("auth.fullName")}
                          placeholder={t("auth.fullNamePlaceholder")}
                          placeholderTextColor={colors.textSoft}
                          style={styles.textInput}
                          onFocus={() => setNameFocused(true)}
                          onBlur={() => setNameFocused(false)}
                        />
                      </View>
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>{t("auth.email")}</Text>
                      <View style={[
                        styles.inputWrapper,
                        emailFocused && styles.inputFocused,
                      ]}>
                        <Ionicons name="mail-outline" size={20} color={colors.textSoft} style={styles.inputIcon} />
                        <TextInput
                          value={email}
                          onChangeText={setEmail}
                          accessibilityLabel={t("auth.email")}
                          placeholder={t("auth.emailPlaceholder")}
                          placeholderTextColor={colors.textSoft}
                          autoCapitalize="none"
                          keyboardType="email-address"
                          autoComplete="email"
                          style={styles.textInput}
                          onFocus={() => setEmailFocused(true)}
                          onBlur={() => setEmailFocused(false)}
                        />
                      </View>
                    </View>

                    <AppButton
                      title={t("auth.signUpBtn")}
                      size="lg"
                      fullWidth
                      onPress={handleValidateStep2}
                    />
                  </View>
                </View>
              )}

              {/* Step 3: Password */}
              {step === 3 && (
                <View>
                  <Text style={styles.title}>{t("auth.createPassword")}</Text>
                  <Text style={styles.subtitle}>
                    {t("auth.createPasswordDesc")}
                  </Text>

                  <View style={styles.form}>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>{t("auth.password")}</Text>
                      <View style={[
                        styles.inputWrapper,
                        passwordFocused && styles.inputFocused,
                      ]}>
                        <Ionicons name="lock-closed-outline" size={20} color={colors.textSoft} style={styles.inputIcon} />
                        <TextInput
                          value={password}
                          onChangeText={setPassword}
                          accessibilityLabel={t("auth.password")}
                          placeholder={t("auth.passwordPlaceholder")}
                          placeholderTextColor={colors.textSoft}
                          secureTextEntry={!showPassword}
                          autoCapitalize="none"
                          autoComplete="new-password"
                          style={styles.textInput}
                          onFocus={() => setPasswordFocused(true)}
                          onBlur={() => setPasswordFocused(false)}
                          editable={!submitting}
                        />
                        <Pressable
                          onPress={() => setShowPassword(!showPassword)}
                          accessibilityRole="button"
                          accessibilityLabel={t(
                            showPassword ? "auth.hidePassword" : "auth.showPassword"
                          )}
                          hitSlop={8}
                          style={styles.eyeButton}
                        >
                          <Ionicons
                            name={showPassword ? "eye-off-outline" : "eye-outline"}
                            size={20}
                            color={colors.textSoft}
                          />
                        </Pressable>
                      </View>
                    </View>

                    <Text style={styles.hint}>
                      {t("auth.passwordHint", { count: PASSWORD_MIN_LENGTH })}
                    </Text>

                    <AppButton
                      title={t("onboarding.continue")}
                      size="lg"
                      fullWidth
                      loading={submitting}
                      disabled={!passwordLongEnough}
                      onPress={handleFinalSubmit}
                    />
                  </View>
                </View>
              )}

              {/* Login option in forms steps */}
              <View style={styles.formFooter}>
                <Text style={styles.alreadyAccountText}>{t("auth.alreadyHaveAccount")}</Text>
                <Link href={LOGIN_ROUTE} asChild>
                  <Pressable accessibilityRole="link" hitSlop={8}>
                    <Text style={styles.formFooterLink}> {t("auth.signIn")}</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
        )}

        {/* Step 4: Success page */}
        {step === 4 && (
          <View style={styles.successContainer}>
            <View style={styles.successIconWrapper}>
              <View style={styles.successIconOuter}>
                <Ionicons name="sparkles" size={54} color={colors.primary} />
              </View>
            </View>

            <Text style={styles.successTitle}>{t("auth.successTitle")}</Text>
            
            <Text style={styles.successSubtitle}>
              {t("auth.successDesc", { email: email.trim().toLowerCase() })}
            </Text>

            <AppButton
              title={t("onboarding.continue")}
              size="lg"
              fullWidth
              onPress={handleExploreApp}
            />
          </View>
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  hint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
  },
  welcomeContainer: {
    flex: 1,
    padding: 30,
    justifyContent: "space-between",
    minHeight: 600,
    alignItems: "center",
  },
  logoHeader: {
    alignItems: "center",
    marginVertical: 32,
    gap: 12,
  },
  brandIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  brandIconWrapperLarge: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 6,
    marginTop: 64,
  },
  logoText: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.primary,
    letterSpacing: 2,
  },
  logoTextLarge: {
    fontSize: 34,
    fontWeight: "700",
    color: colors.primary,
    letterSpacing: 4,
    marginTop: 12,
  },
  welcomeBottom: {
    marginBottom: 60,
    width: "100%",
    paddingHorizontal: 16,
  },
  welcomeTextTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 8,
    textAlign: "center",
  },
  welcomeTextDesc: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textMuted,
    lineHeight: 22,
    marginBottom: 36,
    textAlign: "center",
  },
  welcomeFooter: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
  },
  welcomeFooterText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textMuted,
  },
  welcomeFooterLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  cardWrapper: {
    padding: 24,
  },
  formCard: {
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: radius.xl,
    padding: 28,
    borderWidth: 1,
    borderColor: "rgba(196, 200, 188, 0.3)",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 2,
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textMuted,
    marginTop: 6,
    lineHeight: 22,
    marginBottom: 24,
  },
  form: {
    gap: 16,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textMuted,
    marginLeft: 2,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderWidth: 0,
    borderRadius: radius.md,
    paddingHorizontal: 14,
  },
  inputIcon: {
    marginRight: 10,
  },
  textInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 14,
    fontWeight: "500",
    color: colors.text,
  },
  inputFocused: {
    borderWidth: 2,
    borderColor: "rgba(74, 124, 89, 0.3)",
    backgroundColor: colors.surfaceMuted,
  },
  eyeButton: {
    padding: 8,
  },
  formFooter: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: "rgba(196, 200, 188, 0.3)",
    paddingTop: 16,
  },
  alreadyAccountText: {
    fontSize: 13,
    fontWeight: "500",
    color: colors.textMuted,
  },
  formFooterLink: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
  },
  successContainer: {
    flex: 1,
    padding: 30,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 550,
    backgroundColor: colors.background,
  },
  successIconWrapper: {
    marginBottom: 32,
  },
  successIconOuter: {
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    lineHeight: 30,
  },
  successSubtitle: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 20,
    marginTop: 12,
    marginBottom: 40,
    paddingHorizontal: 16,
  },
  onboardingContainer: {
    flex: 1,
    padding: 24,
    justifyContent: "space-between",
    minHeight: 580,
    alignItems: "center",
  },
  onboardingCard: {
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderRadius: radius.xl,
    padding: 32,
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    marginVertical: 24,
    borderWidth: 1,
    borderColor: "rgba(196, 200, 188, 0.3)",
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 2,
    width: "100%",
  },
  onboardingIconOuter: {
    width: 96,
    height: 96,
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  onboardingTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 12,
  },
  onboardingDesc: {
    fontSize: 14,
    fontWeight: "500",
    color: colors.textMuted,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: 8,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
    marginBottom: 24,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
  },
  activeDot: {
    width: 24,
    backgroundColor: colors.primary,
  },
});
