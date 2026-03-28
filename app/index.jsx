import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from "expo-router";
import { ArrowRight, Lock, Mail, Zap } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import Firestore
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebaseConfig";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const route = useRouter();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert("Error", "Please enter both email and password.");
      return;
    }

    setLoading(true);

    try {
      const usersRef = collection(db, "users");
      const q = query(
        usersRef, 
        where("email", "==", email.toLowerCase().trim()),
        where("password", "==", password)
      );

      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // 1. Get the document ID and the data
        const userDoc = querySnapshot.docs[0];
        const userData = userDoc.data();
        
        // 2. Save everything including the ID
        const sessionData = {
          id: userDoc.id, // Store the Firestore Document ID
          fullName: userData.fullName,
          email: userData.email,
        };
        
        await AsyncStorage.setItem('user', JSON.stringify(sessionData));

        setLoading(false);
        route.replace("/tabs/notes");
      } else {
        setLoading(false);
        Alert.alert("Login Failed", "Invalid email or password.");
      }
    } catch (error) {
      setLoading(false);
      console.error("Login error: ", error);
      Alert.alert("Error", "Something went wrong.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.flex}>
        <View style={styles.innerContainer}>
          <View style={styles.header}>
            <View style={styles.logoSquare}><Zap color="#FFF" size={32} fill="#FFF" /></View>
            <Text style={styles.brandName}>SnapPad</Text>
            <Text style={styles.subtitle}>Capture thoughts in a snap.</Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <Mail color="#999" size={20} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
            </View>

            <View style={styles.inputContainer}>
              <Lock color="#999" size={20} style={styles.inputIcon} />
              <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
            </View>

            <TouchableOpacity 
              style={[styles.button, loading && styles.buttonDisabled]} 
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#FFF" /> : (
                <>
                  <Text style={styles.buttonText}>Login</Text>
                  <ArrowRight color="#FFF" size={20} strokeWidth={3} />
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => route.push("/signup")}>
              <Text style={styles.signUpText}>Sign Up</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  flex: { flex: 1 },
  innerContainer: { flex: 1, paddingHorizontal: 30, justifyContent: "center" },
  header: { alignItems: "center", marginBottom: 50 },
  logoSquare: { width: 64, height: 64, backgroundColor: "#007AFF", borderRadius: 18, justifyContent: "center", alignItems: "center", marginBottom: 15 },
  brandName: { fontSize: 32, fontWeight: "800", color: "#1A1A1A" },
  subtitle: { fontSize: 15, color: "#666", marginTop: 5 },
  form: { width: "100%" },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFF", borderRadius: 14, marginBottom: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: "#E1E1E1" },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 15, fontSize: 16 },
  button: { backgroundColor: "#1A1A1A", flexDirection: "row", paddingVertical: 18, borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 8 },
  buttonDisabled: { backgroundColor: "#444" },
  buttonText: { color: "#FFF", fontSize: 17, fontWeight: "700" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 40 },
  footerText: { color: "#666" },
  signUpText: { color: "#007AFF", fontWeight: "700" },
});