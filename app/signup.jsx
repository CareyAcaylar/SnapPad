import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from "expo-router";
import { ArrowRight, ChevronLeft, Lock, Mail, User, Zap } from "lucide-react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Import Firestore
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebaseConfig";

export default function SignUpScreen() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const route = useRouter();

  const handleSignUp = async () => {
    if (!name || !email || !password) {
      Alert.alert("Error", "Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      // 1. Create the object for Firestore
      const newUser = {
        fullName: name,
        email: email.toLowerCase().trim(),
        password: password, 
        createdAt: serverTimestamp(),
      };

      // 2. Add to Firestore and get the generated ID
      const docRef = await addDoc(collection(db, "users"), newUser);

      // 3. Save to Local Storage WITH THE ID
      const sessionData = {
        id: docRef.id, // This is crucial for Profile updates!
        fullName: name,
        email: email.toLowerCase().trim(),
      };

      await AsyncStorage.setItem('user', JSON.stringify(sessionData));

      setLoading(false);
      route.replace("/tabs/notes");
      
    } catch (error) {
      setLoading(false);
      console.error("SignUp Error: ", error);
      Alert.alert("Sign Up Failed", "Could not connect to the database.");
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scrollContainer} showsVerticalScrollIndicator={false}>
          <TouchableOpacity style={styles.backButton} onPress={() => route.back()}>
            <ChevronLeft color="#1A1A1A" size={28} />
          </TouchableOpacity>

          <View style={styles.centeredContent}>
            <View style={styles.header}>
              <View style={styles.logoSquare}><Zap color="#FFF" size={32} fill="#FFF" /></View>
              <Text style={styles.brandName}>Join SnapPad</Text>
              <Text style={styles.subtitle}>Start capturing your ideas today.</Text>
            </View>

            <View style={styles.form}>
              <View style={styles.inputContainer}>
                <User color="#999" size={20} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />
              </View>

              <View style={styles.inputContainer}>
                <Mail color="#999" size={20} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
              </View>

              <View style={styles.inputContainer}>
                <Lock color="#999" size={20} style={styles.inputIcon} />
                <TextInput style={styles.input} placeholder="Create Password" value={password} onChangeText={setPassword} secureTextEntry />
              </View>

              <TouchableOpacity 
                style={[styles.button, loading && styles.buttonDisabled]} 
                onPress={handleSignUp}
                disabled={loading}
              >
                {loading ? <ActivityIndicator color="#FFF" /> : (
                  <>
                    <Text style={styles.buttonText}>Create Account</Text>
                    <ArrowRight color="#FFF" size={20} strokeWidth={3} />
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => route.push("/")}>
                <Text style={styles.loginText}>Log In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8F9FA" },
  flex: { flex: 1 },
  scrollContainer: { flexGrow: 1, paddingHorizontal: 30, justifyContent: "center" },
  centeredContent: { width: "100%", paddingVertical: 40 },
  backButton: { position: "absolute", top: 20, left: 20, zIndex: 10 },
  header: { alignItems: "center", marginBottom: 40 },
  logoSquare: { width: 64, height: 64, backgroundColor: "#007AFF", borderRadius: 18, justifyContent: "center", alignItems: 'center', marginBottom: 15 },
  brandName: { fontSize: 32, fontWeight: "800", color: "#1A1A1A" },
  subtitle: { fontSize: 15, color: "#666", marginTop: 5 },
  form: { width: "100%" },
  inputContainer: { flexDirection: "row", alignItems: "center", backgroundColor: "#FFF", borderRadius: 14, marginBottom: 16, paddingHorizontal: 15, borderWidth: 1, borderColor: "#E1E1E1" },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 15, fontSize: 16 },
  button: { backgroundColor: "#007AFF", flexDirection: "row", paddingVertical: 18, borderRadius: 14, alignItems: "center", justifyContent: "center", gap: 8 },
  buttonDisabled: { backgroundColor: "#A0CFFF" },
  buttonText: { color: "#FFF", fontSize: 17, fontWeight: "700" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 30 },
  footerText: { color: "#666" },
  loginText: { color: "#007AFF", fontWeight: "700" },
});