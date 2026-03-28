import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Firebase Imports
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../../firebaseConfig";

export default function ProfileScreen() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [updating, setUpdating] = useState(false);
  
  // Modal States
  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [isSupportModalVisible, setSupportModalVisible] = useState(false);

  // Edit Form States
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPassword, setEditPassword] = useState("");

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const storedUser = await AsyncStorage.getItem('user');
      if (storedUser) {
        const parsed = JSON.parse(storedUser);
        setUserData(parsed);
        setEditName(parsed.fullName || "");
        setEditEmail(parsed.email || "");
      }
    } catch (e) {
      console.error("Failed to load user data", e);
    }
  };

  const handleUpdateProfile = async () => {
    if (!editName || !editEmail) {
      Alert.alert("Error", "Name and Email cannot be empty.");
      return;
    }

    // Check if we have the user ID to update the correct document
    if (!userData?.id) {
      Alert.alert("Error", "User ID not found. Please log in again.");
      return;
    }

    setUpdating(true);

    try {
      // 1. Update Firestore Database
      const userRef = doc(db, "users", userData.id);
      
      const updatePayload = {
        fullName: editName,
        email: editEmail.toLowerCase().trim(),
      };

      // Only add password to update if the user typed something
      if (editPassword.trim().length > 0) {
        updatePayload.password = editPassword;
      }

      await updateDoc(userRef, updatePayload);

      // 2. Update Local Storage
      const updatedUser = { 
        ...userData, 
        fullName: editName, 
        email: editEmail 
      };
      
      await AsyncStorage.setItem('user', JSON.stringify(updatedUser));
      
      // 3. Update UI State
      setUserData(updatedUser);
      setUpdating(false);
      setEditModalVisible(false);
      setEditPassword(""); // Clear password field
      Alert.alert("Success", "Profile updated successfully!");
      
    } catch (e) {
      setUpdating(false);
      console.error("Update Error:", e);
      Alert.alert("Error", "Failed to update database. Check your connection.");
    }
  };

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { 
        text: "Logout", 
        style: "destructive", 
        onPress: async () => {
          await AsyncStorage.removeItem('user');
          router.replace('/');
        }
      }
    ]);
  };

  const getInitial = () => {
    if (userData?.fullName) return userData.fullName.charAt(0).toUpperCase();
    return "U";
  };

  const MenuOption = ({ icon, label, color = "#1A1A1A", showArrow = true, onPress }) => (
    <TouchableOpacity style={styles.optionRow} activeOpacity={0.6} onPress={onPress}>
      <View style={styles.optionLeft}>
        <View style={[styles.iconWrapper, { backgroundColor: color + '15' }]}>
          <Ionicons name={icon} size={20} color={color} />
        </View>
        <Text style={[styles.optionLabel, { color: color === "#FF3B30" ? color : "#1A1A1A" }]}>
          {label}
        </Text>
      </View>
      {showArrow && <Ionicons name="chevron-forward" size={18} color="#CCC" />}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitial()}</Text>
            <View style={styles.onlineBadge} />
          </View>
          
          <Text style={styles.userName}>{userData?.fullName || "Guest User"}</Text>
          <Text style={styles.userEmail}>{userData?.email || "No email available"}</Text>
          
          <TouchableOpacity style={styles.editButton} onPress={() => setEditModalVisible(true)}>
            <Text style={styles.editButtonText}>Edit Profile</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>
          <View style={styles.card}>
            <MenuOption 
              icon="help-circle" 
              label="Support" 
              color="#8E8E93" 
              onPress={() => setSupportModalVisible(true)}
            />
            <MenuOption 
              icon="log-out" 
              label="Logout" 
              color="#FF3B30" 
              showArrow={false} 
              onPress={handleLogout}
            />
          </View>
        </View>

        <Text style={styles.versionText}>SnapPad v1.0.0</Text>
      </ScrollView>

      {/* MODAL: EDIT PROFILE */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView 
            behavior={Platform.OS === "ios" ? "padding" : "height"} 
            style={styles.modalContent}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)} disabled={updating}>
                <Ionicons name="close" size={28} color="#1A1A1A" />
              </TouchableOpacity>
            </View>

            <View style={styles.modalForm}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput 
                style={styles.modalInput} 
                value={editName} 
                onChangeText={setEditName} 
                placeholder="Name"
                editable={!updating}
              />

              <Text style={styles.inputLabel}>Email Address</Text>
              <TextInput 
                style={styles.modalInput} 
                value={editEmail} 
                onChangeText={setEditEmail} 
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!updating}
              />

              <Text style={styles.inputLabel}>New Password</Text>
              <TextInput 
                style={styles.modalInput} 
                value={editPassword} 
                onChangeText={setEditPassword} 
                placeholder="Leave blank to keep current"
                secureTextEntry
                editable={!updating}
              />

              <TouchableOpacity 
                style={[styles.saveButton, updating && { opacity: 0.7 }]} 
                onPress={handleUpdateProfile}
                disabled={updating}
              >
                {updating ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* MODAL: SUPPORT */}
      <Modal visible={isSupportModalVisible} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '40%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Support</Text>
              <TouchableOpacity onPress={() => setSupportModalVisible(false)}>
                <Ionicons name="close" size={28} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ padding: 20 }}>
              <Text style={styles.supportText}>
                Need help with SnapPad? Our team is here for you 24/7.
              </Text>
              <View style={styles.supportItem}>
                <Ionicons name="mail-outline" size={20} color="#007AFF" />
                <Text style={styles.supportLink}>support@snappad.com</Text>
              </View>
              <View style={styles.supportItem}>
                <Ionicons name="globe-outline" size={20} color="#007AFF" />
                <Text style={styles.supportLink}>help.snappad.com</Text>
              </View>
              <Text style={styles.supportFooter}>
                Response time is usually under 24 hours.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  profileHeader: { alignItems: 'center', paddingVertical: 30, backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F2F2F2' },
  avatar: { width: 90, height: 90, borderRadius: 45, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', marginBottom: 15, position: 'relative' },
  avatarText: { color: '#FFF', fontSize: 36, fontWeight: '800' },
  onlineBadge: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#34C759', position: 'absolute', bottom: 2, right: 2, borderWidth: 3, borderColor: '#FFF' },
  userName: { fontSize: 24, fontWeight: '800', color: '#1A1A1A' },
  userEmail: { fontSize: 14, color: '#999', marginBottom: 20 },
  editButton: { paddingHorizontal: 25, paddingVertical: 10, borderRadius: 25, backgroundColor: '#F0F0F0' },
  editButtonText: { color: '#1A1A1A', fontWeight: '700', fontSize: 14 },
  section: { marginTop: 25, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 13, fontWeight: '600', color: '#999', textTransform: 'uppercase', marginBottom: 10, marginLeft: 10 },
  card: { backgroundColor: '#FFF', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#F0F0F0' },
  optionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#F8F8F8' },
  optionLeft: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  iconWrapper: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  optionLabel: { fontSize: 16, fontWeight: '600' },
  versionText: { textAlign: 'center', color: '#CCC', fontSize: 12, marginVertical: 30 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, paddingBottom: 40, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 25, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A' },
  modalForm: { padding: 25 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#666', marginBottom: 8, marginLeft: 4 },
  modalInput: { backgroundColor: '#F8F9FA', borderRadius: 12, padding: 15, fontSize: 16, marginBottom: 20, borderWidth: 1, borderColor: '#EEE' },
  saveButton: { backgroundColor: '#007AFF', paddingVertical: 16, borderRadius: 15, alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: '#FFF', fontSize: 16, fontWeight: '700' },
  supportText: { fontSize: 16, color: '#444', lineHeight: 24, marginBottom: 20 },
  supportItem: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 15 },
  supportLink: { fontSize: 16, color: '#007AFF', fontWeight: '600' },
  supportFooter: { fontSize: 13, color: '#999', marginTop: 10, fontStyle: 'italic' }
});