import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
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
import { db } from '../../firebaseConfig';

const { width } = Dimensions.get('window');
const COLUMN_WIDTH = (width - 60) / 2; // Adjusting for padding/gap

export default function NotesScreen() {
  const [notes, setNotes] = useState([]);
  const [filteredNotes, setFilteredNotes] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [isGridView, setIsGridView] = useState(false);

  // Modal States
  const [isAddModalVisible, setAddModalVisible] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const [isEditModalVisible, setEditModalVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    const setupSync = async () => {
      const storedUser = await AsyncStorage.getItem('user');
      if (storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);

        const q = query(
          collection(db, "notes"),
          where("userId", "==", parsedUser.id),
          orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot) => {
          const notesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          setNotes(notesData);
          setFilteredNotes(notesData);
          setLoading(false);
        }, (error) => {
          console.error("Firestore Error:", error);
          setLoading(false);
        });

        return unsubscribe;
      }
    };
    setupSync();
  }, []);

  useEffect(() => {
    const filtered = notes.filter(note => 
      note.title.toLowerCase().includes(search.toLowerCase()) || 
      note.content.toLowerCase().includes(search.toLowerCase())
    );
    setFilteredNotes(filtered);
  }, [search, notes]);

  const handleAddNote = async () => {
    if (!newTitle.trim() || !newContent.trim()) {
      Alert.alert("Empty Fields", "Please add a title and content.");
      return;
    }
    try {
      await addDoc(collection(db, "notes"), {
        userId: user.id,
        title: newTitle,
        content: newContent,
        createdAt: serverTimestamp(),
        dateString: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      });
      setNewTitle('');
      setNewContent('');
      setAddModalVisible(false);
    } catch (e) {
      Alert.alert("Error", "Could not save note.");
    }
  };

  const openNote = (note) => {
    setSelectedNote(note);
    setEditTitle(note.title);
    setEditContent(note.content);
    setEditModalVisible(true);
  };

  const handleUpdateNote = async () => {
    if (!editTitle.trim() || !editContent.trim()) {
      Alert.alert("Empty Fields", "Title and content cannot be empty.");
      return;
    }
    try {
      const noteRef = doc(db, "notes", selectedNote.id);
      await updateDoc(noteRef, {
        title: editTitle,
        content: editContent,
        updatedAt: serverTimestamp()
      });
      setEditModalVisible(false);
      setSelectedNote(null);
    } catch (e) {
      Alert.alert("Error", "Could not update note.");
    }
  };

  const confirmDelete = (noteId) => {
    Alert.alert("Delete Note", "Are you sure you want to remove this snap?", [
      { text: "Cancel", style: "cancel" },
      { 
        text: "Delete", 
        style: "destructive", 
        onPress: async () => {
            await deleteDoc(doc(db, "notes", noteId));
            if(isEditModalVisible) setEditModalVisible(false);
        } 
      }
    ]);
  };

  const renderNote = ({ item }) => (
    <TouchableOpacity 
      style={[styles.noteCard, isGridView && styles.gridNoteCard]} 
      activeOpacity={0.7}
      onPress={() => openNote(item)}
      onLongPress={() => confirmDelete(item.id)}
    >
      <Text style={styles.noteTitle} numberOfLines={1}>{item.title}</Text>
      <Text style={styles.noteContent} numberOfLines={isGridView ? 4 : 2} ellipsizeMode="tail">
        {item.content}
      </Text>
      <View style={styles.noteFooter}>
        <Ionicons name="time-outline" size={10} color="#AAA" />
        <Text style={styles.noteDate}>{item.dateString || 'Just now'}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>My Snaps</Text>
          <Text style={styles.subGreeting}>Welcome, {user?.fullName?.split(' ')[0] || 'User'}</Text>
        </View>
        <TouchableOpacity 
          style={styles.iconCircle} 
          onPress={() => setIsGridView(!isGridView)}
        >
          <Ionicons name={isGridView ? "list" : "grid"} size={20} color="#1A1A1A" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={18} color="#999" style={styles.searchIcon} />
        <TextInput 
          placeholder="Search your snaps..." 
          style={styles.searchInput} 
          placeholderTextColor="#999" 
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          key={isGridView ? 'G' : 'L'} // Required to switch numColumns
          data={filteredNotes}
          keyExtractor={(item) => item.id}
          numColumns={isGridView ? 2 : 1}
          contentContainerStyle={styles.listPadding}
          columnWrapperStyle={isGridView ? styles.gridRow : null}
          renderItem={renderNote}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={60} color="#DDD" />
              <Text style={styles.emptyText}>No notes found. Tap + to start!</Text>
            </View>
          }
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => setAddModalVisible(true)}>
        <Ionicons name="add" size={32} color="#FFF" />
      </TouchableOpacity>

      {/* ADD MODAL */}
      <Modal visible={isAddModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Snap</Text>
              <TouchableOpacity onPress={() => setAddModalVisible(false)}>
                <Ionicons name="close" size={28} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <TextInput style={styles.inputTitle} placeholder="Title" value={newTitle} onChangeText={setNewTitle} placeholderTextColor="#999" />
              <TextInput style={styles.inputBody} placeholder="Write something amazing..." value={newContent} onChangeText={setNewContent} multiline placeholderTextColor="#CCC" />
              <TouchableOpacity style={styles.saveButton} onPress={handleAddNote}>
                <Text style={styles.saveButtonText}>Save Snap</Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>

      {/* EDIT MODAL */}
      <Modal visible={isEditModalVisible} animationType="slide" transparent={true}>
        <View style={styles.modalOverlay}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => confirmDelete(selectedNote?.id)}>
                <Ionicons name="trash-outline" size={24} color="#FF3B30" />
              </TouchableOpacity>
              <Text style={styles.modalTitle}>Edit Snap</Text>
              <TouchableOpacity onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={28} color="#1A1A1A" />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalForm} showsVerticalScrollIndicator={false}>
              <TextInput style={styles.inputTitle} value={editTitle} onChangeText={setEditTitle} placeholder="Title" placeholderTextColor="#999" />
              <TextInput style={styles.inputBody} value={editContent} onChangeText={setEditContent} multiline placeholder="Content" placeholderTextColor="#CCC" />
              <TouchableOpacity style={styles.saveButton} onPress={handleUpdateNote}>
                <Text style={styles.saveButtonText}>Update Snap</Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, marginBottom: 15 },
  greeting: { fontSize: 32, fontWeight: '800', color: '#1A1A1A', letterSpacing: -1 },
  subGreeting: { fontSize: 14, color: '#999', marginTop: -4 },
  iconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#EEE', justifyContent: 'center', alignItems: 'center' },
  searchContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', marginHorizontal: 20, paddingHorizontal: 15, borderRadius: 14, height: 50, borderWidth: 1, borderColor: '#E1E1E1' },
  searchIcon: { marginRight: 10 },
  searchInput: { flex: 1, fontSize: 16, color: '#1A1A1A' },
  listPadding: { padding: 20, paddingBottom: 120 },
  gridRow: { justifyContent: 'space-between' },
  noteCard: { 
    backgroundColor: '#FFF', 
    padding: 16, 
    borderRadius: 20, 
    marginBottom: 15, 
    borderWidth: 1, 
    borderColor: '#E1E1E1', 
    elevation: 2, 
    shadowColor: '#007AFF', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 10,
  },
  gridNoteCard: {
    width: COLUMN_WIDTH,
    height: 160,
  },
  noteTitle: { fontSize: 16, fontWeight: '700', color: '#1A1A1A', marginBottom: 4 },
  noteContent: { fontSize: 13, color: '#666', lineHeight: 18 },
  noteFooter: { flexDirection: 'row', alignItems: 'center', marginTop: 'auto', paddingTop: 8, gap: 4 },
  noteDate: { fontSize: 10, color: '#AAA', fontWeight: '500' },
  fab: { position: 'absolute', bottom: 30, right: 25, width: 64, height: 64, borderRadius: 32, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', elevation: 8 },
  emptyContainer: { alignItems: 'center', marginTop: 100 },
  emptyText: { color: '#999', marginTop: 10, fontSize: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, height: '85%', paddingBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 25, borderBottomWidth: 1, borderBottomColor: '#EEE' },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#1A1A1A' },
  modalForm: { padding: 25 },
  inputTitle: { fontSize: 24, fontWeight: '700', color: '#1A1A1A', marginBottom: 15 },
  inputBody: { fontSize: 18, color: '#444', lineHeight: 26, minHeight: 200, textAlignVertical: 'top' },
  saveButton: { backgroundColor: '#007AFF', paddingVertical: 18, borderRadius: 16, alignItems: 'center', marginTop: 30, marginBottom: 20 },
  saveButtonText: { color: '#FFF', fontSize: 18, fontWeight: '700' }
});