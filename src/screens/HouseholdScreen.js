import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import {
  MEMBER_ROLES,
  MEMBER_ROLE_LIST,
  buildMemberShareText,
  createHouseholdMember,
  getInitials,
  getMemberResponsibilities,
  getMemberRoleMeta,
  updateHouseholdMember,
} from '../models/householdMember';
import {
  getMovingDayCategoryMeta,
  toggleMovingDayTask,
  updateMovingDayTask,
} from '../models/movingDayTask';
import {
  getHouseholdStorageKey,
  loadUserHouseholdMembers,
  saveUserHouseholdMembers,
} from '../services/householdStorage';
import {
  loadUserMovingDayTasks,
  saveUserMovingDayTasks,
} from '../services/movingDayStorage';
import {
  validateEmail,
  validatePhone,
  validateRequired,
} from '../utils/validation';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  badgeStyles,
  layout,
  opacity,
} = theme;

export default function HouseholdScreen({ navigation }) {
  const { user } = useAuth();
  const storageKey = getHouseholdStorageKey(user);
  const hydratedKeyRef = useRef(null);

  const [members, setMembers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [expandedMemberId, setExpandedMemberId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Add / Edit Member Modal State
  const [memberModalVisible, setMemberModalVisible] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [name, setName] = useState('');
  const [role, setRole] = useState(MEMBER_ROLES.HELPER);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState({});

  // Assign Tasks Modal State
  const [assignTargetMember, setAssignTargetMember] = useState(null);

  const loadData = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else if (mode === 'initial') {
        setIsLoading(true);
      }

      const [membersResult, tasksResult] = await Promise.all([
        loadUserHouseholdMembers(user),
        loadUserMovingDayTasks(user),
      ]);

      hydratedKeyRef.current = storageKey;
      setMembers(membersResult.members);
      setTasks(tasksResult.tasks);
      setStorageError(membersResult.error || tasksResult.error || null);
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, storageKey]
  );

  const hasLoadedOnceRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      const mode = hasLoadedOnceRef.current ? 'focus' : 'initial';
      hasLoadedOnceRef.current = true;
      loadData(mode);
    }, [loadData])
  );

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    saveUserHouseholdMembers(user, members).then((res) => {
      if (!res.ok) setStorageError(res.error);
    });
  }, [members, user, storageKey]);

  const summary = useMemo(() => {
    const totalAssigned = tasks.filter(
      (t) => t.assignedTo && t.assignedTo.toLowerCase() !== 'unassigned'
    ).length;
    const completedAssigned = tasks.filter(
      (t) =>
        t.completed &&
        t.assignedTo &&
        t.assignedTo.toLowerCase() !== 'unassigned'
    ).length;
    const unassignedCount = tasks.length - totalAssigned;
    const progress = totalAssigned > 0 ? completedAssigned / totalAssigned : 0;

    return {
      totalMembers: members.length,
      totalAssigned,
      completedAssigned,
      unassignedCount,
      progress,
      percent: Math.round(progress * 100),
    };
  }, [members, tasks]);

  const persistTasks = useCallback(
    async (nextTasks) => {
      setTasks(nextTasks);
      const res = await saveUserMovingDayTasks(user, nextTasks);
      if (!res.ok) {
        setStorageError(res.error);
      }
    },
    [user]
  );

  const openAddMemberModal = () => {
    setEditingMember(null);
    setName('');
    setRole(MEMBER_ROLES.HELPER);
    setPhone('');
    setEmail('');
    setNotes('');
    setFormErrors({});
    setMemberModalVisible(true);
  };

  const openEditMemberModal = (member) => {
    setEditingMember(member);
    setName(member.name);
    setRole(member.role);
    setPhone(member.phone || '');
    setEmail(member.email || '');
    setNotes(member.notes || '');
    setFormErrors({});
    setMemberModalVisible(true);
  };

  const handleSaveMember = async () => {
    const nextErrors = {};
    const nameErr = validateRequired(name, 'Member name');
    if (nameErr) {
      nextErrors.name = nameErr;
    } else {
      const normalizedNew = name.trim().toLowerCase();
      const duplicate = members.find(
        (m) =>
          m.name.trim().toLowerCase() === normalizedNew &&
          m.id !== editingMember?.id
      );
      if (duplicate) {
        nextErrors.name = 'A member with this name already exists.';
      }
    }

    if (phone.trim()) {
      const phoneErr = validatePhone(phone);
      if (phoneErr) nextErrors.phone = phoneErr;
    }

    if (email.trim()) {
      const emailErr = validateEmail(email);
      if (emailErr) nextErrors.email = emailErr;
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      name: name.trim(),
      role,
      phone: phone.trim(),
      email: email.trim(),
      notes: notes.trim(),
    };

    if (editingMember) {
      const oldNameLower = editingMember.name.trim().toLowerCase();
      const newName = payload.name;

      setMembers((prev) =>
        prev.map((m) =>
          m.id === editingMember.id ? updateHouseholdMember(m, payload) : m
        )
      );

      // Keep task assignments synced when a member is renamed
      if (oldNameLower !== newName.toLowerCase()) {
        const renamedTasks = tasks.map((task) =>
          String(task.assignedTo || '').trim().toLowerCase() === oldNameLower
            ? updateMovingDayTask(task, { assignedTo: newName })
            : task
        );
        await persistTasks(renamedTasks);
      }
    } else {
      const created = createHouseholdMember(payload);
      setMembers((prev) => [...prev, created]);
      setExpandedMemberId(created.id);
    }

    setMemberModalVisible(false);
    setEditingMember(null);
  };

  const handleDeleteMember = (member) => {
    const resp = getMemberResponsibilities(member.name, tasks);
    const extraNote =
      resp.total > 0
        ? ` Their ${resp.total} assigned ${
            resp.total === 1 ? 'task' : 'tasks'
          } will become Unassigned.`
        : '';

    Alert.alert(
      `Remove ${member.name}?`,
      `Remove this member from your moving team?${extraNote}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setMembers((prev) => prev.filter((m) => m.id !== member.id));
            if (resp.total > 0) {
              const targetLower = member.name.trim().toLowerCase();
              const updatedTasks = tasks.map((task) =>
                String(task.assignedTo || '').trim().toLowerCase() ===
                targetLower
                  ? updateMovingDayTask(task, { assignedTo: 'Unassigned' })
                  : task
              );
              await persistTasks(updatedTasks);
            }
          },
        },
      ]
    );
  };

  const handleToggleTaskStatus = async (taskId) => {
    const nextTasks = tasks.map((task) =>
      task.id === taskId ? toggleMovingDayTask(task) : task
    );
    await persistTasks(nextTasks);
  };

  const handleToggleTaskAssignment = async (task, memberName) => {
    const isAssigned =
      String(task.assignedTo || '').trim().toLowerCase() ===
      String(memberName || '').trim().toLowerCase();
    const nextAssigned = isAssigned ? 'Unassigned' : memberName;

    const nextTasks = tasks.map((item) =>
      item.id === task.id
        ? updateMovingDayTask(item, { assignedTo: nextAssigned })
        : item
    );
    await persistTasks(nextTasks);
  };

  const handleShareMemberTasks = async (member) => {
    try {
      await Share.share({
        title: `MovingMate tasks for ${member.name}`,
        message: buildMemberShareText(member, tasks),
      });
    } catch {
      Alert.alert(
        'Share unavailable',
        'Could not open the share sheet on this device.'
      );
    }
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {storageError ? (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>{storageError}</Text>
          <TouchableOpacity onPress={() => setStorageError(null)}>
            <Text style={styles.dismissText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Team Summary Card */}
      <DashboardCard
        variant="elevated"
        overline="FAMILY & HELPER SHARING"
        title={`${summary.percent}% Responsibilities Done`}
        subtitle={`${summary.totalMembers} team ${
          summary.totalMembers === 1 ? 'member' : 'members'
        } · ${summary.completedAssigned}/${summary.totalAssigned} assigned tasks completed`}
        headerRight={
          <TouchableOpacity
            style={styles.movingDayLink}
            onPress={() => navigation?.navigate('MovingDay')}
            accessibilityRole="button"
          >
            <Text style={styles.movingDayLinkText}>Move Day →</Text>
          </TouchableOpacity>
        }
        style={styles.summaryCard}
      >
        <ProgressBar
          progress={summary.progress}
          height={12}
          style={styles.progressBar}
        />

        <View style={styles.miniStatsRow}>
          <View style={styles.miniStat}>
            <Text style={styles.miniStatValue}>{summary.totalMembers}</Text>
            <Text style={styles.miniStatLabel}>Members</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.success }]}>
              {summary.completedAssigned}
            </Text>
            <Text style={styles.miniStatLabel}>Done</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.warning }]}>
              {summary.unassignedCount}
            </Text>
            <Text style={styles.miniStatLabel}>Unassigned</Text>
          </View>
        </View>
      </DashboardCard>

      <View style={styles.headingRow}>
        <Text style={styles.listHeading}>Household & Helpers</Text>
        <AppButton
          title="+ Add Member"
          onPress={openAddMemberModal}
          style={styles.addBtn}
          textStyle={styles.addBtnText}
        />
      </View>
    </View>
  );

  const renderMemberCard = ({ item: member }) => {
    const roleMeta = getMemberRoleMeta(member.role);
    const resp = getMemberResponsibilities(member.name, tasks);
    const isExpanded = expandedMemberId === member.id;

    return (
      <View style={styles.memberCard}>
        {/* Member Header */}
        <TouchableOpacity
          style={styles.memberHeader}
          onPress={() =>
            setExpandedMemberId((prev) =>
              prev === member.id ? null : member.id
            )
          }
          activeOpacity={opacity.pressed}
        >
          <View
            style={[
              styles.avatar,
              { backgroundColor: roleMeta.backgroundColor },
            ]}
          >
            <Text style={[styles.avatarText, { color: roleMeta.color }]}>
              {getInitials(member.name)}
            </Text>
          </View>

          <View style={styles.memberInfo}>
            <View style={styles.nameRow}>
              <Text style={styles.memberName}>{member.name}</Text>
              <View
                style={[
                  styles.roleBadge,
                  { backgroundColor: roleMeta.backgroundColor },
                ]}
              >
                <Text style={[styles.roleText, { color: roleMeta.color }]}>
                  {roleMeta.label}
                </Text>
              </View>
            </View>

            {(member.phone || member.email) ? (
              <Text style={styles.contactText} numberOfLines={1}>
                {[member.phone, member.email].filter(Boolean).join(' · ')}
              </Text>
            ) : (
              <Text style={styles.contactMuted}>No contact details added</Text>
            )}
          </View>
        </TouchableOpacity>

        {member.notes ? (
          <Text style={styles.memberNotes}>{member.notes}</Text>
        ) : null}

        {/* Responsibility Progress */}
        <View style={styles.respBox}>
          <View style={styles.respHeader}>
            <Text style={styles.respLabel}>ASSIGNED TASKS</Text>
            <Text style={styles.respCount}>
              {resp.completed}/{resp.total} done ({resp.percent}%)
            </Text>
          </View>
          <ProgressBar
            progress={resp.progress}
            height={8}
            fillColor={
              resp.total > 0 && resp.completed === resp.total
                ? colors.success
                : colors.primary
            }
          />
        </View>

        {/* Action Strip */}
        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.assignBtn}
            onPress={() => setAssignTargetMember(member)}
            accessibilityRole="button"
          >
            <Text style={styles.assignBtnText}>Assign Tasks</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryPill}
            onPress={() => handleShareMemberTasks(member)}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryPillText}>Share</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryPill}
            onPress={() => openEditMemberModal(member)}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryPillText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deletePill}
            onPress={() => handleDeleteMember(member)}
            accessibilityRole="button"
          >
            <Text style={styles.deleteText}>Delete</Text>
          </TouchableOpacity>
        </View>

        {/* Expandable Assigned Task List */}
        {resp.total > 0 ? (
          <View style={styles.taskSection}>
            <TouchableOpacity
              style={styles.expandToggle}
              onPress={() =>
                setExpandedMemberId((prev) =>
                  prev === member.id ? null : member.id
                )
              }
            >
              <Text style={styles.expandText}>
                {isExpanded
                  ? 'Hide task list ▲'
                  : `View ${resp.total} assigned ${
                      resp.total === 1 ? 'task' : 'tasks'
                    } ▼`}
              </Text>
            </TouchableOpacity>

            {isExpanded ? (
              <View style={styles.assignedList}>
                {resp.tasks.map((task) => {
                  const catMeta = getMovingDayCategoryMeta(task.category);
                  return (
                    <TouchableOpacity
                      key={task.id}
                      style={[
                        styles.assignedRow,
                        task.completed && styles.assignedRowDone,
                      ]}
                      onPress={() => handleToggleTaskStatus(task.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: task.completed }}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          task.completed && styles.checkboxChecked,
                        ]}
                      >
                        {task.completed ? (
                          <Text style={styles.checkmark}>✓</Text>
                        ) : null}
                      </View>
                      <View style={styles.assignedCopy}>
                        <Text
                          style={[
                            styles.assignedTitle,
                            task.completed && styles.assignedTitleDone,
                          ]}
                        >
                          {task.title}
                        </Text>
                        <Text style={styles.assignedMeta}>
                          {catMeta.label}
                          {task.timeSlot ? ` · ${task.timeSlot}` : ''}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.statusTag,
                          task.completed
                            ? styles.statusTagDone
                            : styles.statusTagPending,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            task.completed
                              ? { color: colors.success }
                              : { color: colors.warning },
                          ]}
                        >
                          {task.completed ? 'Done' : 'Pending'}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={styles.noTasksHint}>
            No tasks assigned yet — tap Assign Tasks to delegate work.
          </Text>
        )}
      </View>
    );
  };

  if (isLoading && members.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading household team...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={members}
        keyExtractor={(item) => item.id}
        renderItem={renderMemberCard}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No household members yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap + Add Member to invite family, friends, or movers and track
              shared responsibilities.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadData('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      {/* Add / Edit Member Modal */}
      <Modal
        visible={memberModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMemberModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setMemberModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingMember ? 'Edit Member' : 'Add Helper / Member'}
              </Text>

              <AppInput
                label="Name *"
                value={name}
                onChangeText={(text) => {
                  setName(text);
                  if (formErrors.name) {
                    setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                placeholder="e.g. Sam Rivera"
                autoCapitalize="words"
                error={formErrors.name}
              />

              <Text style={styles.fieldLabel}>Role</Text>
              <View style={styles.chipRow}>
                {MEMBER_ROLE_LIST.map((opt) => {
                  const active = role === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: opt.backgroundColor,
                          borderColor: opt.color,
                        },
                      ]}
                      onPress={() => setRole(opt.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && {
                            color: opt.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <AppInput
                label="Phone number (optional)"
                value={phone}
                onChangeText={(text) => {
                  setPhone(text);
                  if (formErrors.phone) {
                    setFormErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                placeholder="+1 (555) 234-5678"
                keyboardType="phone-pad"
                error={formErrors.phone}
              />

              <AppInput
                label="Email address (optional)"
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (formErrors.email) {
                    setFormErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="helper@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                error={formErrors.email}
              />

              <AppInput
                label="Notes / responsibility hint (optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="e.g. Bringing a pickup truck at 9 AM"
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setMemberModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingMember ? 'Save Changes' : 'Add Member'}
                  onPress={handleSaveMember}
                  style={styles.modalBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Assign Moving Tasks Modal */}
      <Modal
        visible={Boolean(assignTargetMember)}
        transparent
        animationType="slide"
        onRequestClose={() => setAssignTargetMember(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setAssignTargetMember(null)}
          />
          {assignTargetMember ? (
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>
                Assign Tasks to {assignTargetMember.name}
              </Text>
              <Text style={styles.modalSubtitle}>
                Tap any moving-day task to assign or unassign it.
              </Text>

              <ScrollView
                style={styles.assignScroll}
                showsVerticalScrollIndicator={false}
              >
                {tasks.length === 0 ? (
                  <Text style={styles.noTasksHint}>
                    No moving-day tasks found. Add tasks on the Moving Day screen
                    first.
                  </Text>
                ) : (
                  tasks.map((task) => {
                    const isAssigned =
                      String(task.assignedTo || '').trim().toLowerCase() ===
                      assignTargetMember.name.trim().toLowerCase();
                    const catMeta = getMovingDayCategoryMeta(task.category);
                    return (
                      <TouchableOpacity
                        key={task.id}
                        style={[
                          styles.assignRow,
                          isAssigned && styles.assignRowSelected,
                        ]}
                        onPress={() =>
                          handleToggleTaskAssignment(
                            task,
                            assignTargetMember.name
                          )
                        }
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isAssigned }}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            isAssigned && styles.checkboxAssigned,
                          ]}
                        >
                          {isAssigned ? (
                            <Text style={styles.checkmark}>✓</Text>
                          ) : null}
                        </View>
                        <View style={styles.assignedCopy}>
                          <Text style={styles.assignedTitle}>{task.title}</Text>
                          <Text style={styles.assignedMeta}>
                            {catMeta.label} · Currently:{' '}
                            {task.assignedTo || 'Unassigned'}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.assignStatusBadge,
                            task.completed
                              ? { color: colors.success }
                              : { color: colors.textMuted },
                          ]}
                        >
                          {task.completed ? 'Done' : 'Open'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })
                )}
              </ScrollView>

              <AppButton
                title="Done"
                onPress={() => setAssignTargetMember(null)}
                style={styles.doneAssignBtn}
              />
            </View>
          ) : null}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  listContent: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
  headerContainer: {
    marginBottom: spacing.sm,
  },
  warningBanner: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: '#EAD2A6',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    flex: 1,
  },
  dismissText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  summaryCard: {
    marginBottom: spacing.base,
  },
  movingDayLink: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  movingDayLinkText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    marginTop: spacing.md,
    marginBottom: spacing.base,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  miniStat: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  miniStatValue: {
    ...typography.title,
    color: colors.textPrimary,
  },
  miniStatLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  listHeading: {
    ...typography.title,
    color: colors.textPrimary,
    flex: 1,
  },
  addBtn: {
    minHeight: 38,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.pill,
  },
  addBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },

  // Member Card
  memberCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  memberHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  avatarText: {
    ...typography.subtitle,
    fontWeight: typography.fontWeight.bold,
  },
  memberInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: 2,
  },
  memberName: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
  },
  roleBadge: {
    ...badgeStyles.base,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
  },
  roleText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  contactText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  contactMuted: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  memberNotes: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    lineHeight: 19,
  },
  respBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  respHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  respLabel: {
    ...typography.overline,
    color: colors.textMuted,
  },
  respCount: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  cardActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.md,
  },
  assignBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.pill,
  },
  assignBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },
  secondaryPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.pill,
  },
  secondaryPillText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  deletePill: {
    backgroundColor: colors.errorSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.pill,
  },
  deleteText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: typography.fontWeight.semibold,
  },
  taskSection: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.sm,
  },
  expandToggle: {
    paddingVertical: spacing.xs,
  },
  expandText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  assignedList: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  assignedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.sm + 2,
  },
  assignedRowDone: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.round,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm + 2,
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkboxAssigned: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 14,
  },
  assignedCopy: {
    flex: 1,
    paddingRight: spacing.xs,
  },
  assignedTitle: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  assignedTitleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  assignedMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: 1,
  },
  statusTag: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  statusTagDone: {
    backgroundColor: colors.successSoft,
  },
  statusTagPending: {
    backgroundColor: colors.warningSoft,
  },
  statusTagText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  noTasksHint: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: 'italic',
    marginTop: spacing.sm,
  },
  separator: {
    height: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  // Modals
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  modalBackdrop: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '88%',
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.base,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  modalBtn: {
    flex: 1,
    minHeight: 48,
  },
  assignScroll: {
    maxHeight: 340,
    marginBottom: spacing.base,
  },
  assignRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  assignRowSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  assignStatusBadge: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: spacing.xs,
  },
  doneAssignBtn: {
    minHeight: 48,
  },
});
