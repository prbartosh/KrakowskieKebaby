import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Image,
  TextInput,
  ActivityIndicator,
  Modal,
  Pressable,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';

const ROLE_COLORS = {
  USER: '#6b7280',
  OWNER: '#f59e0b',
  ADMIN: '#ef4444',
};

const ROLE_ICONS = {
  USER: 'person-outline',
  OWNER: 'business-outline',
  ADMIN: 'shield-checkmark-outline',
};

const AdminPanelScreen = ({ navigation }) => {
  const { colors } = useTheme();
  const { state } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [confirmModal, setConfirmModal] = useState({ visible: false, action: null, title: '', message: '' });

  const showAlert = (title, message) => {
    if (Platform.OS === 'web') {
      window.alert(`${title}\n\n${message}`);
    } else {
      Alert.alert(title, message);
    }
  };

  const loadUsers = async () => {
    try {
      const data = await adminAPI.getUsers(state?.userToken);
      setUsers(data || []);
    } catch (error) {
      showAlert('Błąd', error?.message || 'Nie udało się pobrać listy użytkowników');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadUsers();
    }, [state?.userToken])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUsers();
    setRefreshing(false);
  };

  const showConfirm = (title, message, action) => {
    setConfirmModal({ visible: true, action, title, message });
  };

  const handleConfirmAction = async () => {
    const { action } = confirmModal;
    setConfirmModal({ visible: false, action: null, title: '', message: '' });
    if (action) await action();
  };

  const handleDeleteUser = (user) => {
    setModalVisible(false);
    showConfirm(
      'Usuń użytkownika',
      `Czy na pewno chcesz usunąć użytkownika "${user.username}"? Ta operacja jest nieodwracalna.`,
      async () => {
        setActionLoading(user.id);
        try {
          await adminAPI.deleteUser(user.id, state?.userToken);
          setUsers(prev => prev.filter(u => u.id !== user.id));
          showAlert('Sukces', 'Użytkownik został usunięty');
        } catch (error) {
          showAlert('Błąd', error?.message || 'Nie udało się usunąć użytkownika');
        } finally {
          setActionLoading(null);
        }
      }
    );
  };

  const handleSetRole = (user, newRole) => {
    const roleNames = {
      'USER': 'Użytkownika',
      'OWNER': 'Właściciela',
      'ADMIN': 'Admina',
    };
    const warningText = newRole === 'ADMIN' 
      ? ' To da mu pełny dostęp do panelu administratora!' 
      : newRole === 'USER' 
        ? ' Użytkownik straci specjalne uprawnienia.'
        : '';
    
    setModalVisible(false);
    showConfirm(
      `Zmień rolę na ${newRole}`,
      `Czy na pewno chcesz zmienić rolę użytkownika "${user.username}" na ${roleNames[newRole]}?${warningText}`,
      async () => {
        setActionLoading(user.id);
        try {
          await adminAPI.setRole(user.id, newRole, state?.userToken);
          setUsers(prev =>
            prev.map(u => (u.id === user.id ? { ...u, role_name: newRole } : u))
          );
          showAlert('Sukces', `${user.username} ma teraz rolę ${newRole}`);
        } catch (error) {
          showAlert('Błąd', error?.message || 'Nie udało się zmienić roli');
        } finally {
          setActionLoading(null);
        }
      }
    );
  };

  const openUserActions = (user) => {
    setSelectedUser(user);
    setModalVisible(true);
  };

  const filteredUsers = users.filter(user => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      user.username.toLowerCase().includes(q) ||
      user.email.toLowerCase().includes(q) ||
      user.role_name.toLowerCase().includes(q)
    );
  });

  const renderUser = ({ item }) => {
    const roleColor = ROLE_COLORS[item.role_name] || ROLE_COLORS.USER;
    const roleIcon = ROLE_ICONS[item.role_name] || ROLE_ICONS.USER;
    const isLoading = actionLoading === item.id;

    return (
      <TouchableOpacity
        style={[styles.userCard, { backgroundColor: colors.card }]}
        onPress={() => openUserActions(item)}
        disabled={isLoading}
      >
        <Image
          source={{
            uri: item.avatar_URL || `https://ui-avatars.com/api/?name=${encodeURIComponent(item.username)}&background=random&size=100`,
          }}
          style={styles.avatar}
        />
        <View style={styles.userInfo}>
          <Text style={[styles.username, { color: colors.text }]}>{item.username}</Text>
          <Text style={[styles.email, { color: colors.muted }]}>{item.email}</Text>
          <View style={[styles.roleBadge, { backgroundColor: roleColor + '20' }]}>
            <Ionicons name={roleIcon} size={12} color={roleColor} />
            <Text style={[styles.roleText, { color: roleColor }]}>{item.role_name}</Text>
          </View>
        </View>
        {isLoading ? (
          <ActivityIndicator size="small" color={colors.primary} />
        ) : (
          <Ionicons name="chevron-forward" size={20} color={colors.muted} />
        )}
      </TouchableOpacity>
    );
  };

  const stats = {
    total: users.length,
    admins: users.filter(u => u.role_name === 'ADMIN').length,
    owners: users.filter(u => u.role_name === 'OWNER').length,
    users: users.filter(u => u.role_name === 'USER').length,
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Panel Admina</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Stats Row */}
      <View style={[styles.statsRow, { backgroundColor: colors.card }]}>
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: colors.text }]}>{stats.total}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Wszyscy</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: ROLE_COLORS.ADMIN }]}>{stats.admins}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Admini</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: ROLE_COLORS.OWNER }]}>{stats.owners}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Właściciele</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
        <View style={styles.statItem}>
          <Text style={[styles.statNumber, { color: ROLE_COLORS.USER }]}>{stats.users}</Text>
          <Text style={[styles.statLabel, { color: colors.muted }]}>Użytkownicy</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={[styles.searchInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            placeholder="Szukaj użytkownika..."
            placeholderTextColor={colors.muted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchText, { color: colors.text }]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.muted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* User List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.muted }]}>Ładowanie użytkowników...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredUsers}
          keyExtractor={(item) => item.id}
          renderItem={renderUser}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={48} color={colors.muted} />
              <Text style={[styles.emptyText, { color: colors.muted }]}>
                {searchQuery ? 'Nie znaleziono użytkowników' : 'Brak użytkowników'}
              </Text>
            </View>
          )}
        />
      )}

      {/* User Actions Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
          <Pressable style={[styles.modalContent, { backgroundColor: colors.card }]} onPress={e => e.stopPropagation()}>
            {selectedUser && (
              <>
                <View style={styles.modalHeader}>
                  <Image
                    source={{
                      uri: selectedUser.avatar_URL || `https://ui-avatars.com/api/?name=${encodeURIComponent(selectedUser.username)}&background=random&size=100`,
                    }}
                    style={styles.modalAvatar}
                  />
                  <Text style={[styles.modalUsername, { color: colors.text }]}>{selectedUser.username}</Text>
                  <Text style={[styles.modalEmail, { color: colors.muted }]}>{selectedUser.email}</Text>
                  <View style={[styles.modalRoleBadge, { backgroundColor: (ROLE_COLORS[selectedUser.role_name] || ROLE_COLORS.USER) + '20' }]}>
                    <Ionicons name={ROLE_ICONS[selectedUser.role_name] || ROLE_ICONS.USER} size={14} color={ROLE_COLORS[selectedUser.role_name] || ROLE_COLORS.USER} />
                    <Text style={[styles.modalRoleText, { color: ROLE_COLORS[selectedUser.role_name] || ROLE_COLORS.USER }]}>{selectedUser.role_name}</Text>
                  </View>
                </View>

                <Text style={[styles.modalSectionTitle, { color: colors.muted }]}>Zmień rolę na:</Text>
                <View style={styles.modalActions}>
                  {selectedUser.role_name !== 'USER' && (
                    <TouchableOpacity
                      style={[styles.modalAction, { backgroundColor: ROLE_COLORS.USER + '15' }]}
                      onPress={() => handleSetRole(selectedUser, 'USER')}
                    >
                      <Ionicons name="person-outline" size={20} color={ROLE_COLORS.USER} />
                      <Text style={[styles.modalActionText, { color: ROLE_COLORS.USER }]}>USER</Text>
                    </TouchableOpacity>
                  )}

                  {selectedUser.role_name !== 'OWNER' && (
                    <TouchableOpacity
                      style={[styles.modalAction, { backgroundColor: ROLE_COLORS.OWNER + '15' }]}
                      onPress={() => handleSetRole(selectedUser, 'OWNER')}
                    >
                      <Ionicons name="business-outline" size={20} color={ROLE_COLORS.OWNER} />
                      <Text style={[styles.modalActionText, { color: ROLE_COLORS.OWNER }]}>OWNER</Text>
                    </TouchableOpacity>
                  )}

                  {selectedUser.role_name !== 'ADMIN' && (
                    <TouchableOpacity
                      style={[styles.modalAction, { backgroundColor: ROLE_COLORS.ADMIN + '15' }]}
                      onPress={() => handleSetRole(selectedUser, 'ADMIN')}
                    >
                      <Ionicons name="shield-checkmark-outline" size={20} color={ROLE_COLORS.ADMIN} />
                      <Text style={[styles.modalActionText, { color: ROLE_COLORS.ADMIN }]}>ADMIN</Text>
                    </TouchableOpacity>
                  )}

                  <View style={[styles.modalDivider, { backgroundColor: colors.border }]} />

                  <TouchableOpacity
                    style={[styles.modalAction, { backgroundColor: '#fee2e2' }]}
                    onPress={() => handleDeleteUser(selectedUser)}
                  >
                    <Ionicons name="trash-outline" size={20} color="#dc2626" />
                    <Text style={[styles.modalActionText, { color: '#dc2626' }]}>Usuń użytkownika</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={[styles.modalCloseButton, { borderColor: colors.border }]}
                  onPress={() => setModalVisible(false)}
                >
                  <Text style={[styles.modalCloseText, { color: colors.text }]}>Anuluj</Text>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Confirm Action Modal */}
      <Modal
        visible={confirmModal.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setConfirmModal({ visible: false, action: null, title: '', message: '' })}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setConfirmModal({ visible: false, action: null, title: '', message: '' })}>
          <Pressable style={[styles.confirmModalContent, { backgroundColor: colors.card }]} onPress={e => e.stopPropagation()}>
            <Text style={[styles.confirmTitle, { color: colors.text }]}>{confirmModal.title}</Text>
            <Text style={[styles.confirmMessage, { color: colors.muted }]}>{confirmModal.message}</Text>
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={[styles.confirmButton, { backgroundColor: colors.border }]}
                onPress={() => setConfirmModal({ visible: false, action: null, title: '', message: '' })}
              >
                <Text style={[styles.confirmButtonText, { color: colors.text }]}>Anuluj</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, { backgroundColor: colors.primary }]}
                onPress={handleConfirmAction}
              >
                <Text style={[styles.confirmButtonText, { color: '#fff' }]}>Potwierdź</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    paddingVertical: 16,
    paddingHorizontal: 8,
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 12,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
    alignSelf: 'center',
  },
  searchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  searchInput: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  searchText: {
    flex: 1,
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#e0e0e0',
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  username: {
    fontSize: 15,
    fontWeight: '600',
  },
  email: {
    fontSize: 12,
    fontWeight: '500',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    fontWeight: '500',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '500',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 16,
    padding: 24,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  modalAvatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginBottom: 12,
  },
  modalUsername: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  modalEmail: {
    fontSize: 14,
    marginBottom: 12,
  },
  modalRoleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  modalRoleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalActions: {
    gap: 10,
    marginBottom: 16,
  },
  modalSectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  modalDivider: {
    height: 1,
    marginVertical: 6,
  },
  modalAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 12,
  },
  modalActionText: {
    fontSize: 15,
    fontWeight: '600',
  },
  modalCloseButton: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 15,
    fontWeight: '600',
  },
  // Confirm modal styles
  confirmModalContent: {
    width: '90%',
    maxWidth: 360,
    borderRadius: 16,
    padding: 24,
  },
  confirmTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  confirmMessage: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
    textAlign: 'center',
  },
  confirmButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  confirmButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  confirmButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
});

export default AdminPanelScreen;
