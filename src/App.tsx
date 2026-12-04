import { Info } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnnouncementsStrip } from './components/AnnouncementsStrip';
import { BellsView } from './components/BellsView';
import { BottomNav } from './components/BottomNav';
import { DaySchedule } from './components/DaySchedule';
import { GroupPickerSheet } from './components/GroupPickerSheet';
import { Header } from './components/Header';
import { LiveStatusCard } from './components/LiveStatusCard';
import { MiniBellsCard } from './components/MiniBellsCard';
import { SourceSettingsSheet } from './components/SourceSettingsSheet';
import { SubstitutionsView } from './components/SubstitutionsView';
import { WeekStrip } from './components/WeekStrip';
import { KTGS_GROUPS } from './data/ktgsSnapshot';
import { useClock } from './hooks/useClock';
import { useTheme } from './hooks/useTheme';
import { normalizeGroupKey } from './services/eiosParser';
import {
  loadAnnouncements,
  loadGroups,
  loadWeekSchedule,
} from './services/scheduleRepository';
import {
  getInitialDeepLinkGroup,
  hapticSuccess,
  loadRecentGroups,
  loadSavedGroupName,
  pushRecentGroup,
  saveGroupName,
  syncTelegramBackButton,
} from './services/telegram';
import type {
  Announcement,
  AppTab,
  DataSourceStatus,
  Group,
  Lesson,
  SubstitutionItem,
} from './types/schedule';
import { resolveGroupBellSchedule } from './utils/bellUtils';
import {
  addDays,
  computeLiveStatus,
  getCollegeNow,
  getMondayOfWeek,
  getWeekDays,
} from './utils/timeUtils';

function getInitialStudyDate(todayStr: string, weekday: number): string {
  return weekday === 7 ? addDays(todayStr, 1) : todayStr;
}

export default function App() {
  const collegeNow = useClock(15000);
  const { theme, toggleTheme, isTelegram } = useTheme();

  const [activeTab, setActiveTab] = useState<AppTab>('schedule');
  const [groups, setGroups] = useState<Group[]>(KTGS_GROUPS);
  const [selectedGroup, setSelectedGroup] = useState<Group | null>(null);
  const [recentGroups, setRecentGroups] = useState<string[]>(() =>
    loadRecentGroups(),
  );
  const [bootstrapping, setBootstrapping] = useState(true);

  const [selectedDateStr, setSelectedDateStr] = useState<string>(() =>
    getInitialStudyDate(collegeNow.dateStr, collegeNow.weekday),
  );
  const [weekMondayStr, setWeekMondayStr] = useState<string>(() =>
    getMondayOfWeek(
      getInitialStudyDate(collegeNow.dateStr, collegeNow.weekday),
    ),
  );

  const [weekLessons, setWeekLessons] = useState<Lesson[]>([]);
  const [todayWeekLessons, setTodayWeekLessons] = useState<Lesson[]>([]);
  const [substitutions, setSubstitutions] = useState<SubstitutionItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [sourceStatus, setSourceStatus] = useState<DataSourceStatus | null>(
    null,
  );
  const [scheduleLoading, setScheduleLoading] = useState(false);

  const [isGroupSheetOpen, setGroupSheetOpen] = useState(false);
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  const currentStudyMonday = useMemo(
    () =>
      getMondayOfWeek(
        getInitialStudyDate(collegeNow.dateStr, collegeNow.weekday),
      ),
    [collegeNow.dateStr, collegeNow.weekday],
  );

  // Sync Telegram BackButton & Escape key when modals are open
  useEffect(() => {
    const hasOpenModal = isGroupSheetOpen || isSettingsOpen;
    const closeAll = () => {
      setGroupSheetOpen(false);
      setSettingsOpen(false);
    };

    const cleanupTgBack = syncTelegramBackButton(hasOpenModal, closeAll);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && hasOpenModal) {
        closeAll();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cleanupTgBack();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isGroupSheetOpen, isSettingsOpen]);

  // Initial load: resolve saved/deep-linked group immediately, then sync groups & announcements
  useEffect(() => {
    let cancelled = false;
    const initialDate = getCollegeNow().dateStr;

    async function bootstrap() {
      try {
        const savedName = await loadSavedGroupName();
        const immediateTarget = getInitialDeepLinkGroup() ?? savedName;
        if (immediateTarget) {
          const targetKey = normalizeGroupKey(immediateTarget);
          const quickMatch = KTGS_GROUPS.find(
            (g) => normalizeGroupKey(g.name) === targetKey,
          );
          if (quickMatch) {
            setSelectedGroup(quickMatch);
            setRecentGroups(pushRecentGroup(quickMatch.name));
          }
        }
        setBootstrapping(false);

        const [groupsRes, announcementsList] = await Promise.all([
          loadGroups({ todayStr: initialDate }),
          loadAnnouncements(),
        ]);

        if (cancelled) return;

        setGroups(groupsRes.groups);
        setSourceStatus(groupsRes.status);
        setAnnouncements(announcementsList);

        if (immediateTarget) {
          const targetKey = normalizeGroupKey(immediateTarget);
          const found = groupsRes.groups.find(
            (g) => normalizeGroupKey(g.name) === targetKey,
          );
          if (found) {
            setSelectedGroup(found);
            await saveGroupName(found.name);
            setRecentGroups(pushRecentGroup(found.name));
          }
        }
      } finally {
        if (!cancelled) {
          setBootstrapping(false);
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchScheduleData = useCallback(
    async (group: Group, targetMonday: string, forceRefresh = false) => {
      setScheduleLoading(true);
      try {
        const res = await loadWeekSchedule(group, targetMonday, {
          todayStr: collegeNow.dateStr,
          forceRefresh,
        });
        setWeekLessons(res.lessons);
        setSubstitutions(res.substitutions);
        setSourceStatus(res.status);

        if (targetMonday === currentStudyMonday) {
          setTodayWeekLessons(res.lessons);
        } else {
          const todayRes = await loadWeekSchedule(group, currentStudyMonday, {
            todayStr: collegeNow.dateStr,
            forceRefresh,
          });
          setTodayWeekLessons(todayRes.lessons);
        }
      } finally {
        setScheduleLoading(false);
      }
    },
    [collegeNow.dateStr, currentStudyMonday],
  );

  // Load schedule whenever selectedGroup or weekMondayStr changes
  useEffect(() => {
    if (!selectedGroup) return;
    let cancelled = false;

    async function load() {
      setScheduleLoading(true);
      try {
        const res = await loadWeekSchedule(selectedGroup!, weekMondayStr, {
          todayStr: collegeNow.dateStr,
        });
        if (cancelled) return;
        setWeekLessons(res.lessons);
        setSubstitutions(res.substitutions);
        setSourceStatus(res.status);

        if (weekMondayStr === currentStudyMonday) {
          setTodayWeekLessons(res.lessons);
        } else {
          const todayRes = await loadWeekSchedule(
            selectedGroup!,
            currentStudyMonday,
            { todayStr: collegeNow.dateStr },
          );
          if (!cancelled) {
            setTodayWeekLessons(todayRes.lessons);
          }
        }
      } finally {
        if (!cancelled) {
          setScheduleLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [selectedGroup, weekMondayStr, collegeNow.dateStr, currentStudyMonday]);

  const handleSelectGroup = async (group: Group) => {
    setSelectedGroup(group);
    setGroupSheetOpen(false);
    hapticSuccess();
    await saveGroupName(group.name);
    setRecentGroups(pushRecentGroup(group.name));
  };

  const handleReloadAll = async () => {
    const groupsRes = await loadGroups({
      todayStr: collegeNow.dateStr,
      forceRefresh: true,
    });
    setGroups(groupsRes.groups);
    setSourceStatus(groupsRes.status);

    if (selectedGroup) {
      const updatedGroup =
        groupsRes.groups.find(
          (g) =>
            normalizeGroupKey(g.name) === normalizeGroupKey(selectedGroup.name),
        ) ?? selectedGroup;
      setSelectedGroup(updatedGroup);
      await fetchScheduleData(updatedGroup, weekMondayStr, true);
    }
  };

  const weekDays = useMemo(
    () => getWeekDays(weekMondayStr, collegeNow.dateStr),
    [weekMondayStr, collegeNow.dateStr],
  );

  const selectedDayLessons = useMemo(
    () => weekLessons.filter((l) => l.date === selectedDateStr),
    [weekLessons, selectedDateStr],
  );

  const todayLessons = useMemo(
    () => todayWeekLessons.filter((l) => l.date === collegeNow.dateStr),
    [todayWeekLessons, collegeNow.dateStr],
  );

  const bellSchedule = useMemo(
    () =>
      resolveGroupBellSchedule({
        group: selectedGroup,
        lessons:
          weekMondayStr === currentStudyMonday
            ? weekLessons
            : [...todayWeekLessons, ...weekLessons],
        todayLessons,
        sourceOrigin: sourceStatus?.origin ?? null,
      }),
    [
      selectedGroup,
      weekMondayStr,
      currentStudyMonday,
      weekLessons,
      todayWeekLessons,
      todayLessons,
      sourceStatus?.origin,
    ],
  );

  const activeTodayBells = bellSchedule.hasTodayVariant
    ? bellSchedule.todaySlots
    : bellSchedule.slots;

  const liveStatus = useMemo(
    () =>
      computeLiveStatus(
        collegeNow.minutes,
        collegeNow.dateStr,
        todayLessons,
        todayWeekLessons,
        activeTodayBells,
      ),
    [
      collegeNow.minutes,
      collegeNow.dateStr,
      todayLessons,
      todayWeekLessons,
      activeTodayBells,
    ],
  );

  const groupSubstitutionsCount = useMemo(() => {
    if (!selectedGroup) return 0;
    const key = normalizeGroupKey(selectedGroup.name);
    return substitutions.filter((s) => normalizeGroupKey(s.groupName) === key)
      .length;
  }, [selectedGroup, substitutions]);

  const handlePrevWeek = () => {
    const prevMonday = addDays(weekMondayStr, -7);
    setWeekMondayStr(prevMonday);
    setSelectedDateStr(prevMonday);
  };

  const handleNextWeek = () => {
    const nextMonday = addDays(weekMondayStr, 7);
    setWeekMondayStr(nextMonday);
    setSelectedDateStr(nextMonday);
  };

  const handleGoToday = () => {
    const targetDate = getInitialStudyDate(
      collegeNow.dateStr,
      collegeNow.weekday,
    );
    setWeekMondayStr(getMondayOfWeek(targetDate));
    setSelectedDateStr(targetDate);
  };

  const isCurrentWeek = weekMondayStr === currentStudyMonday;

  return (
    <div className="app-viewport">
      <div className="app-shell">
        <Header
          selectedGroup={selectedGroup}
          activeTab={activeTab}
          groupSubstitutionsCount={groupSubstitutionsCount}
          collegeTimeStr={collegeNow.timeStr}
          theme={theme}
          isTelegram={isTelegram}
          sourceStatus={sourceStatus}
          onChangeTab={setActiveTab}
          onOpenGroupPicker={() => setGroupSheetOpen(true)}
          onToggleTheme={toggleTheme}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="app-main">
          {sourceStatus && sourceStatus.origin !== 'eios-live' && (
            <div className="source-strip" role="status">
              <div className="source-strip-left">
                <Info size={14} color="var(--amber-ink)" style={{ flexShrink: 0 }} />
                <span className="source-strip-text">
                  {sourceStatus.warningMessage || 'Демо-данные КТиПТ'}
                </span>
              </div>
              <button
                id="btn-source-strip-configure"
                type="button"
                className="source-strip-action"
                onClick={() => setSettingsOpen(true)}
              >
                Источник
              </button>
            </div>
          )}

          {bootstrapping && !selectedGroup ? (
            <div className="lessons-list" aria-busy="true">
              <div className="skeleton-card" />
              <div className="skeleton-card" />
              <div className="skeleton-card" />
            </div>
          ) : !selectedGroup ? (
            <div className="welcome-wrap">
              <GroupPickerSheet
                mode="welcome"
                isOpen={true}
                groups={groups}
                selectedGroup={null}
                recentGroupNames={recentGroups}
                onSelectGroup={handleSelectGroup}
                onClose={() => {}}
              />
            </div>
          ) : (
            <div key={activeTab} className="tab-view-enter">
              {activeTab === 'schedule' && (
                <div className="desktop-layout-grid">
                  <aside className="layout-rail">
                    <LiveStatusCard
                      status={liveStatus}
                      collegeTimeStr={collegeNow.timeStr}
                    />

                    <MiniBellsCard
                      nowMinutes={collegeNow.minutes}
                      weekday={collegeNow.weekday}
                      selectedGroup={selectedGroup}
                      bellSchedule={bellSchedule}
                      onOpenBells={() => setActiveTab('bells')}
                    />

                    <AnnouncementsStrip
                      announcements={announcements}
                      activeGroupName={selectedGroup?.name}
                    />
                  </aside>

                  <div className="layout-stage">
                    <WeekStrip
                      weekMondayStr={weekMondayStr}
                      weekDays={weekDays}
                      selectedDateStr={selectedDateStr}
                      isCurrentWeek={isCurrentWeek}
                      weekLessons={weekLessons}
                      onSelectDate={setSelectedDateStr}
                      onPrevWeek={handlePrevWeek}
                      onNextWeek={handleNextWeek}
                      onGoToday={handleGoToday}
                    />

                    <DaySchedule
                      selectedDateStr={selectedDateStr}
                      todayStr={collegeNow.dateStr}
                      nowMinutes={collegeNow.minutes}
                      lessons={selectedDayLessons}
                      liveStatus={liveStatus}
                      loading={scheduleLoading}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'bells' && (
                <BellsView
                  nowMinutes={collegeNow.minutes}
                  collegeTimeStr={collegeNow.timeStr}
                  weekday={collegeNow.weekday}
                  selectedGroup={selectedGroup}
                  bellSchedule={bellSchedule}
                />
              )}

              {activeTab === 'substitutions' && (
                <SubstitutionsView
                  selectedGroup={selectedGroup}
                  substitutions={substitutions}
                  announcements={announcements}
                />
              )}
            </div>
          )}
        </main>

        <BottomNav
          activeTab={activeTab}
          groupSubstitutionsCount={groupSubstitutionsCount}
          onChangeTab={setActiveTab}
        />

        <GroupPickerSheet
          mode="sheet"
          isOpen={isGroupSheetOpen}
          groups={groups}
          selectedGroup={selectedGroup}
          recentGroupNames={recentGroups}
          onSelectGroup={handleSelectGroup}
          onClose={() => setGroupSheetOpen(false)}
        />

        <SourceSettingsSheet
          isOpen={isSettingsOpen}
          status={sourceStatus}
          onClose={() => setSettingsOpen(false)}
          onReload={handleReloadAll}
        />
      </div>
    </div>
  );
}
