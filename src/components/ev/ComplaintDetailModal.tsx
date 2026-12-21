import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Car,
  Clock,
  Forward,
  MessageSquare,
  Send,
  Store,
  User,
  X,
} from 'lucide-react-native';

import { DESKTOP_BREAKPOINT, EVColors, EVRadius, EVShadow } from '@/constants/evTheme';
import {
  addComplaintResponse,
  escalateComplaintToCompany,
  subscribeResponsesForComplaint,
  updateCustomerComplaintStatus,
  updateDealerComplaintStatus,
} from '@/services/firestoreService';
import {
  COMPLAINT_STATUSES,
  ESCALATION_REASONS,
  type ComplaintResponse,
  type ComplaintStatus,
  type CustomerComplaint,
  type DealerComplaint,
  type UserProfile,
} from '@/types/models';
import { confirmAction } from '@/utils/confirmAction';
import { formatDateTime } from '@/utils/idGenerator';
import { EscalationBadge, PriorityBadge, RoleBadge, StatusBadge } from './StatusBadge';

type ComplaintUnion =
  | { type: 'customer'; data: CustomerComplaint }
  | { type: 'dealer'; data: DealerComplaint };

interface ComplaintDetailModalProps {
  visible: boolean;
  complaint: ComplaintUnion | null;
  currentUser: UserProfile;
  canUpdateStatus: boolean;
  canRespond: boolean;
  onClose: () => void;
  onUpdated: () => void;
}

export function ComplaintDetailModal(props: ComplaintDetailModalProps) {
  if (!props.visible || !props.complaint) return null;
  return (
    <ComplaintDetailModalInner
      key={props.complaint.data.id}
      {...props}
      complaint={props.complaint}
    />
  );
}

function ComplaintDetailModalInner({
  visible,
  complaint,
  currentUser,
  canUpdateStatus,
  canRespond,
  onClose,
  onUpdated,
}: Omit<ComplaintDetailModalProps, 'complaint'> & { complaint: ComplaintUnion }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= DESKTOP_BREAKPOINT;

  const [responses, setResponses] = useState<ComplaintResponse[]>([]);
  const [loadingResponses, setLoadingResponses] = useState(true);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus>(
    complaint.data.status
  );
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Dealer -> Company escalation form state
  const [showEscalationForm, setShowEscalationForm] = useState(false);
  const [escalationReason, setEscalationReason] = useState<string>(ESCALATION_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [escalationNotes, setEscalationNotes] = useState('');
  const [escalating, setEscalating] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    const unsubscribe = subscribeResponsesForComplaint(
      currentUser,
      complaint.data.id,
      (list) => {
        setResponses(list);
        setLoadingResponses(false);
      },
      (errText) => {
        setFeedback({ type: 'error', text: errText });
        setLoadingResponses(false);
      }
    );
    return () => unsubscribe();
  }, [complaint.data.id, currentUser]);

  const { type, data } = complaint;

  const handleEscalateToCompany = async () => {
    if (type !== 'customer') return;
    const finalReason =
      escalationReason === 'Other' ? customReason.trim() : escalationReason;
    if (!finalReason) {
      setFeedback({ type: 'error', text: 'Please provide a reason for escalation.' });
      return;
    }
    if (escalationNotes.trim().length < 10) {
      setFeedback({
        type: 'error',
        text: 'Please add technical findings or explanation (at least 10 characters).',
      });
      return;
    }

    const confirmed = await confirmAction(
      'Forward to Company Admin',
      `Escalate complaint ${data.complaintId} to EV CARE Company Admin?\n\nReason: ${finalReason}`,
      'Forward to Company'
    );
    if (!confirmed) return;

    setFeedback(null);
    setEscalating(true);
    try {
      await escalateComplaintToCompany({
        complaintDocId: data.id,
        dealer: currentUser,
        reason: finalReason,
        notes: escalationNotes,
      });
      setShowEscalationForm(false);
      setEscalationNotes('');
      setCustomReason('');
      setFeedback({
        type: 'success',
        text: 'Complaint forwarded to Company Admin. Original ID and history preserved.',
      });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to escalate complaint.',
      });
    } finally {
      setEscalating(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (selectedStatus === 'Resolved' || selectedStatus === 'Closed') {
      const confirmed = await confirmAction(
        `Mark as ${selectedStatus}`,
        `Are you sure you want to update ${data.complaintId} to "${selectedStatus}"?`,
        'Update Status'
      );
      if (!confirmed) return;
    }

    setFeedback(null);
    setUpdatingStatus(true);
    try {
      if (type === 'customer') {
        await updateCustomerComplaintStatus({
          complaintDocId: data.id,
          newStatus: selectedStatus,
          updatedBy: currentUser,
          note: statusNote,
        });
      } else {
        await updateDealerComplaintStatus({
          complaintDocId: data.id,
          newStatus: selectedStatus,
          updatedBy: currentUser,
          note: statusNote,
        });
      }
      setStatusNote('');
      setFeedback({ type: 'success', text: `Status updated to ${selectedStatus}.` });
      onUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update status.',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim()) return;
    setFeedback(null);
    setSendingReply(true);
    try {
      await addComplaintResponse({
        complaintType: type,
        complaintDocId: data.id,
        complaintId: data.complaintId,
        customerUid: type === 'customer' ? data.customerUid : undefined,
        dealerId: data.dealerId,
        dealerUid: type === 'dealer' ? data.dealerUid : undefined,
        author: currentUser,
        message: replyText,
      });
      setReplyText('');
      setFeedback({ type: 'success', text: 'Response posted successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to send response.',
      });
    } finally {
      setSendingReply(false);
    }
  };

  const dealerResponses = responses.filter((r) => r.authorRole === 'dealer');
  const companyResponses = responses.filter((r) => r.authorRole === 'company');
  const showSplitForCustomer = currentUser.role === 'customer';

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, isDesktop && styles.sheetDesktop, EVShadow.raised]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.headerTopRow}>
                <Text style={styles.complaintId}>{data.complaintId}</Text>
                <StatusBadge status={data.status} />
                <PriorityBadge priority={data.priority} />
                {type === 'customer' ? (
                  <EscalationBadge status={data.escalationStatus} />
                ) : null}
              </View>
              <Text style={styles.title} numberOfLines={2}>
                {data.title || data.category}
              </Text>
              <Text style={styles.meta}>
                {data.category} • Filed {formatDateTime(data.createdAt)}
              </Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={8}>
              <X size={20} color={EVColors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
            {/* Automotive Hero Image matching reference Complaint Details */}
            {type === 'customer' ? (
              <View style={styles.detailHeroWrap}>
                <Image
                  source={require('@/assets/images/ev/customer-ev-hero.jpg')}
                  style={styles.detailHeroImg}
                  resizeMode="cover"
                />
              </View>
            ) : (
              <View style={styles.detailHeroWrap}>
                <Image
                  source={require('@/assets/images/ev/dealer-building-hero.jpg')}
                  style={styles.detailHeroImg}
                  resizeMode="cover"
                />
              </View>
            )}

            {feedback ? (
              <View
                style={[
                  styles.feedbackBox,
                  feedback.type === 'error' ? styles.feedbackError : styles.feedbackSuccess,
                ]}>
                <Text
                  style={[
                    styles.feedbackText,
                    { color: feedback.type === 'error' ? EVColors.danger : EVColors.success },
                  ]}>
                  {feedback.text}
                </Text>
              </View>
            ) : null}

            {/* Details Cards */}
            <View style={styles.infoGrid}>
              {type === 'customer' ? (
                <>
                  <View style={styles.infoCard}>
                    <View style={styles.infoHeader}>
                      <Car size={15} color={EVColors.electric} />
                      <Text style={styles.infoHeaderText}>Vehicle Details</Text>
                    </View>
                    <Text style={styles.infoPrimary}>{data.vehicleModel}</Text>
                    <Text style={styles.infoSecondary}>
                      Reg: {data.registrationNumber || 'N/A'} • ID: {data.vehicleId || '—'}
                    </Text>
                  </View>

                  <View style={styles.infoCard}>
                    <View style={styles.infoHeader}>
                      <User size={15} color={EVColors.electric} />
                      <Text style={styles.infoHeaderText}>Customer</Text>
                    </View>
                    <Text style={styles.infoPrimary}>{data.customerName}</Text>
                    <Text style={styles.infoSecondary}>
                      {data.customerId} • {data.customerPhone || data.customerEmail}
                    </Text>
                  </View>

                  <View style={styles.infoCard}>
                    <View style={styles.infoHeader}>
                      <Store size={15} color={EVColors.electric} />
                      <Text style={styles.infoHeaderText}>Assigned Dealer</Text>
                    </View>
                    <Text style={styles.infoPrimary}>{data.dealerName}</Text>
                    <Text style={styles.infoSecondary}>Dealer ID: {data.dealerId}</Text>
                  </View>
                </>
              ) : (
                <View style={styles.infoCard}>
                  <View style={styles.infoHeader}>
                    <Building2 size={15} color={EVColors.electric} />
                    <Text style={styles.infoHeaderText}>Submitting Dealership</Text>
                  </View>
                  <Text style={styles.infoPrimary}>{data.dealerName}</Text>
                  <Text style={styles.infoSecondary}>
                    {data.dealerId} • {data.dealerEmail}
                  </Text>
                  {data.relatedVehicleModel ? (
                    <Text style={styles.infoSecondary}>
                      Vehicle Model: {data.relatedVehicleModel}
                    </Text>
                  ) : null}
                  {data.relatedCustomerComplaintId ? (
                    <Text style={styles.infoSecondary}>
                      Linked Customer Ticket: {data.relatedCustomerComplaintId}
                    </Text>
                  ) : null}
                </View>
              )}
            </View>

            {/* Description */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Complaint Description</Text>
              <View style={styles.descriptionBox}>
                <Text style={styles.descriptionText}>{data.description}</Text>
              </View>
            </View>

            {/* Escalation Summary Banner (visible when escalated) */}
            {type === 'customer' && data.escalationStatus === 'escalated' ? (
              <View style={styles.escalationSummaryBox}>
                <View style={styles.escalationSummaryHeader}>
                  <AlertTriangle size={16} color="#B91C1C" />
                  <Text style={styles.escalationSummaryTitle}>
                    Escalated to Company Admin
                  </Text>
                </View>
                <Text style={styles.escalationSummaryLine}>
                  <Text style={styles.boldLabel}>Reason: </Text>
                  {data.escalationReason || 'Escalated by dealer'}
                </Text>
                {data.escalationNotes ? (
                  <Text style={styles.escalationSummaryLine}>
                    <Text style={styles.boldLabel}>Technical Findings: </Text>
                    {data.escalationNotes}
                  </Text>
                ) : null}
                <Text style={styles.escalationSummaryMeta}>
                  Forwarded by {data.escalatedByName || data.dealerName}
                  {data.escalatedAt ? ` • ${formatDateTime(data.escalatedAt)}` : ''}
                </Text>
              </View>
            ) : null}

            {/* Dealer "Forward to Company" Section */}
            {currentUser.role === 'dealer' &&
            type === 'customer' &&
            data.escalationStatus !== 'escalated' ? (
              <View style={styles.section}>
                {!showEscalationForm ? (
                  <Pressable
                    onPress={() => {
                      setFeedback(null);
                      setShowEscalationForm(true);
                    }}
                    style={({ pressed }) => [
                      styles.forwardTriggerBtn,
                      pressed && { opacity: 0.88 },
                    ]}>
                    <Forward size={17} color="#FFFFFF" />
                    <Text style={styles.forwardTriggerText}>Forward to Company</Text>
                  </Pressable>
                ) : (
                  <View style={styles.escalationFormPanel}>
                    <View style={styles.escalationIconCircle}>
                      <AlertCircle size={26} color="#FFFFFF" />
                    </View>
                    <Text style={styles.escalationHeroTitle}>
                      Unable to resolve this issue?
                    </Text>
                    <Text style={styles.escalationFormSubCentered}>
                      Provide reason to forward complaint {data.complaintId} to Company Admin.
                      Original history and responses will be preserved.
                    </Text>

                    <Text style={styles.formMiniLabel}>Escalation Reason *</Text>
                    <View style={styles.reasonWrap}>
                      {ESCALATION_REASONS.map((r) => {
                        const active = escalationReason === r;
                        return (
                          <Pressable
                            key={r}
                            onPress={() => setEscalationReason(r)}
                            style={[
                              styles.reasonChip,
                              active && styles.reasonChipActive,
                            ]}>
                            <Text
                              style={[
                                styles.reasonChipText,
                                active && styles.reasonChipTextActive,
                              ]}>
                              {r}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    {escalationReason === 'Other' ? (
                      <TextInput
                        value={customReason}
                        onChangeText={setCustomReason}
                        placeholder="Specify reason for escalation..."
                        placeholderTextColor={EVColors.textMuted}
                        style={styles.noteInput}
                      />
                    ) : null}

                    <Text style={styles.formMiniLabel}>
                      Additional Explanation / Technical Findings *
                    </Text>
                    <TextInput
                      value={escalationNotes}
                      onChangeText={setEscalationNotes}
                      placeholder="Summarize diagnostics completed, findings, part numbers, and why company support is needed..."
                      placeholderTextColor={EVColors.textMuted}
                      multiline
                      textAlignVertical="top"
                      style={[styles.noteInput, { minHeight: 88 }]}
                    />

                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Pressable
                        onPress={() => setShowEscalationForm(false)}
                        style={styles.cancelEscalationBtn}>
                        <Text style={styles.cancelEscalationText}>Cancel</Text>
                      </Pressable>
                      <Pressable
                        onPress={handleEscalateToCompany}
                        disabled={escalating}
                        style={({ pressed }) => [
                          styles.confirmEscalationBtn,
                          pressed && { opacity: 0.9 },
                          escalating && { opacity: 0.6 },
                        ]}>
                        {escalating ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={styles.primaryBtnText}>Confirm Escalation</Text>
                        )}
                      </Pressable>
                    </View>
                  </View>
                )}
              </View>
            ) : null}

            {/* Status Update Controls (Dealer / Company) */}
            {canUpdateStatus ? (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Update Complaint Status</Text>
                <View style={styles.statusPanel}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.statusRow}>
                    {COMPLAINT_STATUSES.map((st) => {
                      const active = selectedStatus === st;
                      return (
                        <Pressable
                          key={st}
                          onPress={() => setSelectedStatus(st)}
                          style={[styles.statusOption, active && styles.statusOptionActive]}>
                          <Text
                            style={[
                              styles.statusOptionText,
                              active && styles.statusOptionTextActive,
                            ]}>
                            {st}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  <TextInput
                    value={statusNote}
                    onChangeText={setStatusNote}
                    placeholder="Add status update note (optional)..."
                    placeholderTextColor={EVColors.textMuted}
                    style={styles.noteInput}
                  />
                  <Pressable
                    onPress={handleUpdateStatus}
                    disabled={updatingStatus}
                    style={({ pressed }) => [
                      styles.primaryBtn,
                      pressed && { opacity: 0.9 },
                      updatingStatus && { opacity: 0.6 },
                    ]}>
                    {updatingStatus ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.primaryBtnText}>Save Status ({selectedStatus})</Text>
                    )}
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Responses */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <MessageSquare size={16} color={EVColors.navy} />
                <Text style={styles.sectionTitle}>
                  Responses ({responses.length})
                </Text>
              </View>

              {loadingResponses ? (
                <ActivityIndicator size="small" color={EVColors.electric} style={{ marginVertical: 12 }} />
              ) : responses.length === 0 ? (
                <View style={styles.mutedBox}>
                  <Text style={styles.mutedText}>No responses yet.</Text>
                </View>
              ) : showSplitForCustomer ? (
                <View style={{ gap: 12 }}>
                  <View style={styles.responseGroup}>
                    <Text style={styles.responseGroupLabel}>
                      Dealer Responses ({dealerResponses.length})
                    </Text>
                    {dealerResponses.length === 0 ? (
                      <Text style={styles.mutedText}>No dealer response yet.</Text>
                    ) : (
                      dealerResponses.map((resp) => (
                        <ResponseItem key={resp.id} resp={resp} />
                      ))
                    )}
                  </View>
                  <View style={styles.responseGroup}>
                    <Text style={styles.responseGroupLabel}>
                      Company Responses ({companyResponses.length})
                    </Text>
                    {companyResponses.length === 0 ? (
                      <Text style={styles.mutedText}>No company response yet.</Text>
                    ) : (
                      companyResponses.map((resp) => (
                        <ResponseItem key={resp.id} resp={resp} />
                      ))
                    )}
                  </View>
                  {responses.some((r) => r.authorRole === 'customer') ? (
                    <View style={styles.responseGroup}>
                      <Text style={styles.responseGroupLabel}>Your Follow-ups</Text>
                      {responses
                        .filter((r) => r.authorRole === 'customer')
                        .map((resp) => (
                          <ResponseItem key={resp.id} resp={resp} />
                        ))}
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={{ gap: 10 }}>
                  {responses.map((resp) => (
                    <ResponseItem key={resp.id} resp={resp} />
                  ))}
                </View>
              )}

              {canRespond ? (
                <View style={styles.replyBox}>
                  <TextInput
                    value={replyText}
                    onChangeText={setReplyText}
                    placeholder={
                      type === 'dealer'
                        ? currentUser.role === 'company'
                          ? 'Write a response to the dealer...'
                          : 'Add a follow-up message...'
                        : currentUser.role === 'customer'
                          ? 'Add a comment or follow-up...'
                          : 'Write a response to the customer...'
                    }
                    placeholderTextColor={EVColors.textMuted}
                    multiline
                    style={styles.replyInput}
                  />
                  <Pressable
                    onPress={handleSendReply}
                    disabled={sendingReply || !replyText.trim()}
                    style={({ pressed }) => [
                      styles.sendBtn,
                      (!replyText.trim() || sendingReply) && { opacity: 0.5 },
                      pressed && { opacity: 0.85 },
                    ]}>
                    {sendingReply ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Send size={17} color="#FFFFFF" />
                    )}
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Status History Timeline */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Clock size={16} color={EVColors.navy} />
                <Text style={styles.sectionTitle}>Status History</Text>
              </View>
              <View style={styles.timeline}>
                {(data.statusHistory ?? []).length === 0 ? (
                  <Text style={styles.mutedText}>No history entries recorded.</Text>
                ) : (
                  [...data.statusHistory].reverse().map((entry, idx) => (
                    <View key={`${entry.timestamp}-${idx}`} style={styles.timelineItem}>
                      <View style={styles.timelineDotCol}>
                        <View
                          style={[
                            styles.timelineDot,
                            idx === 0 && { backgroundColor: EVColors.electric },
                          ]}
                        />
                        {idx < data.statusHistory.length - 1 ? (
                          <View style={styles.timelineLine} />
                        ) : null}
                      </View>
                      <View style={styles.timelineContent}>
                        <View style={styles.timelineHeader}>
                          <StatusBadge status={entry.status} />
                          <Text style={styles.timelineDate}>
                            {formatDateTime(entry.timestamp)}
                          </Text>
                        </View>
                        <Text style={styles.timelineNote}>{entry.note}</Text>
                        <Text style={styles.timelineAuthor}>
                          By {entry.updatedByName} ({entry.updatedByRole})
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function ResponseItem({ resp }: { resp: ComplaintResponse }) {
  const isCompany = resp.authorRole === 'company';
  const isDealer = resp.authorRole === 'dealer';
  return (
    <View
      style={[
        styles.responseCard,
        isCompany && styles.responseCardCompany,
        isDealer && styles.responseCardDealer,
      ]}>
      <View style={styles.responseHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={styles.responseAuthor}>{resp.authorName}</Text>
          <RoleBadge role={resp.authorRole} />
        </View>
        <Text style={styles.responseDate}>{formatDateTime(resp.createdAt)}</Text>
      </View>
      <Text style={styles.responseMessage}>{resp.message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 31, 58, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  sheet: {
    width: '100%',
    maxHeight: '92%',
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.xl,
    overflow: 'hidden',
  },
  sheetDesktop: {
    maxWidth: 760,
    maxHeight: '88%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: EVColors.border,
    backgroundColor: EVColors.surfaceMuted,
    gap: 12,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  complaintId: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.navy,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: EVColors.textPrimary,
    marginTop: 2,
  },
  meta: {
    fontSize: 12,
    color: EVColors.textMuted,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: EVColors.surface,
    borderWidth: 1,
    borderColor: EVColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 18,
    gap: 18,
    paddingBottom: 32,
  },
  detailHeroWrap: {
    width: '100%',
    height: 152,
    borderRadius: EVRadius.lg,
    overflow: 'hidden',
    backgroundColor: EVColors.navyDeep,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  detailHeroImg: {
    width: '100%',
    height: '100%',
  },
  feedbackBox: {
    padding: 12,
    borderRadius: EVRadius.md,
    borderWidth: 1,
  },
  feedbackError: {
    backgroundColor: EVColors.dangerSoft,
    borderColor: EVColors.dangerBorder,
  },
  feedbackSuccess: {
    backgroundColor: EVColors.successSoft,
    borderColor: EVColors.successBorder,
  },
  feedbackText: {
    fontSize: 13,
    fontWeight: '600',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  infoCard: {
    flex: 1,
    minWidth: 200,
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 12,
    gap: 4,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  infoHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    color: EVColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  infoPrimary: {
    fontSize: 14,
    fontWeight: '700',
    color: EVColors.navy,
  },
  infoSecondary: {
    fontSize: 12,
    color: EVColors.textSecondary,
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: EVColors.navy,
  },
  descriptionBox: {
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 14,
  },
  descriptionText: {
    fontSize: 14,
    color: EVColors.textPrimary,
    lineHeight: 21,
  },
  statusPanel: {
    backgroundColor: EVColors.electricSoft,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.electricBorder,
    padding: 14,
    gap: 10,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusOption: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: EVRadius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  statusOptionActive: {
    backgroundColor: EVColors.navy,
    borderColor: EVColors.navy,
  },
  statusOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  statusOptionTextActive: {
    color: '#FFFFFF',
  },
  noteInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: EVColors.border,
    borderRadius: EVRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: EVColors.textPrimary,
  },
  primaryBtn: {
    backgroundColor: EVColors.electric,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
    alignItems: 'center',
  },
  assignBtn: {
    backgroundColor: EVColors.navy,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
    alignItems: 'center',
  },
  escalationSummaryBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
    borderRadius: EVRadius.md,
    padding: 14,
    gap: 5,
  },
  escalationSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 2,
  },
  escalationSummaryTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#B91C1C',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  escalationSummaryLine: {
    fontSize: 13,
    color: EVColors.textPrimary,
    lineHeight: 19,
  },
  boldLabel: {
    fontWeight: '700',
    color: EVColors.navy,
  },
  escalationSummaryMeta: {
    fontSize: 11,
    color: EVColors.textMuted,
    marginTop: 2,
  },
  forwardTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#B91C1C',
    paddingVertical: 12,
    borderRadius: EVRadius.md,
  },
  forwardTriggerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  escalationFormPanel: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E1E9F4',
    borderRadius: EVRadius.lg,
    padding: 18,
    gap: 12,
  },
  escalationIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  escalationHeroTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: EVColors.navy,
    textAlign: 'center',
  },
  escalationFormSubCentered: {
    fontSize: 12,
    color: EVColors.textMuted,
    lineHeight: 18,
    textAlign: 'center',
    marginBottom: 4,
  },
  formMiniLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.navy,
  },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  reasonChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: EVRadius.full,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.borderStrong,
  },
  reasonChipActive: {
    backgroundColor: EVColors.electric,
    borderColor: EVColors.electric,
  },
  reasonChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: EVColors.textSecondary,
  },
  reasonChipTextActive: {
    color: '#FFFFFF',
  },
  cancelEscalationBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: EVRadius.md,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: EVColors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelEscalationText: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.textSecondary,
  },
  confirmEscalationBtn: {
    flex: 1,
    backgroundColor: EVColors.electric,
    paddingVertical: 12,
    borderRadius: EVRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  mutedBox: {
    backgroundColor: EVColors.surfaceMuted,
    borderRadius: EVRadius.md,
    padding: 14,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  mutedText: {
    fontSize: 13,
    color: EVColors.textMuted,
    fontStyle: 'italic',
  },
  responseGroup: {
    gap: 8,
    padding: 12,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
  },
  responseGroupLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: EVColors.navy,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  responseCard: {
    backgroundColor: EVColors.surface,
    borderRadius: EVRadius.md,
    borderWidth: 1,
    borderColor: EVColors.border,
    padding: 12,
    gap: 6,
  },
  responseCardDealer: {
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
  },
  responseCardCompany: {
    borderLeftWidth: 3,
    borderLeftColor: EVColors.navy,
  },
  responseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  responseAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: EVColors.textPrimary,
  },
  responseDate: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
  responseMessage: {
    fontSize: 14,
    color: EVColors.textSecondary,
    lineHeight: 20,
  },
  replyBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 4,
  },
  replyInput: {
    flex: 1,
    backgroundColor: EVColors.surfaceMuted,
    borderWidth: 1,
    borderColor: EVColors.border,
    borderRadius: EVRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: EVColors.textPrimary,
    minHeight: 46,
    maxHeight: 110,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: EVRadius.md,
    backgroundColor: EVColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeline: {
    paddingLeft: 4,
  },
  timelineItem: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineDotCol: {
    alignItems: 'center',
    width: 14,
  },
  timelineDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: EVColors.borderStrong,
    marginTop: 5,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: EVColors.border,
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
    gap: 4,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  timelineDate: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
  timelineNote: {
    fontSize: 13,
    color: EVColors.textPrimary,
  },
  timelineAuthor: {
    fontSize: 11,
    color: EVColors.textMuted,
  },
});
