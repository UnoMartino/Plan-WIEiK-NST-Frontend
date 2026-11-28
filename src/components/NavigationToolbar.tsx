import React, { useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Bookmark,
  Clock,
  Sparkles,
} from 'lucide-react'
import type { FilterSettings, WeekendZjazd, Session } from '../types/schedule'
import {
  formatDayFull,
  formatWeekendLabel,
  formatMonthYear,
  addDays,
  getTodayString,
} from '../utils/dateUtils'
import { getNearestWeekend } from '../utils/scheduleParser'

interface NavigationToolbarProps {
  settings: FilterSettings
  onUpdateSettings: (newSettings: Partial<FilterSettings>) => void
  zjazdy: WeekendZjazd[]
  currentWeekend: WeekendZjazd | undefined
  periodSessions: Session[]
  nonEmptyDates: string[]
}

export const NavigationToolbar: React.FC<NavigationToolbarProps> = ({
  settings,
  onUpdateSettings,
  zjazdy,
  currentWeekend,
  periodSessions,
  nonEmptyDates,
}) => {
  const [showZjazdPicker, setShowZjazdPicker] = useState(false)
  const currentDate = new Date(settings.selectedDate + 'T00:00:00')

  // In Day view, locate the nearest previous and next non-empty dates (skipping empty days)
  let prevNonEmptyDate: string | undefined
  for (let i = nonEmptyDates.length - 1; i >= 0; i--) {
    if (nonEmptyDates[i] < settings.selectedDate) {
      prevNonEmptyDate = nonEmptyDates[i]
      break
    }
  }
  const nextNonEmptyDate = nonEmptyDates.find((d) => d > settings.selectedDate)

  const isPrevDisabled =
    settings.viewMode === 'day' && nonEmptyDates.length > 0 && !prevNonEmptyDate
  const isNextDisabled =
    settings.viewMode === 'day' && nonEmptyDates.length > 0 && !nextNonEmptyDate

  const handlePrev = () => {
    if (settings.viewMode === 'day') {
      if (prevNonEmptyDate) {
        onUpdateSettings({ selectedDate: prevNonEmptyDate })
      } else if (nonEmptyDates.length === 0) {
        onUpdateSettings({ selectedDate: addDays(settings.selectedDate, -1) })
      }
    } else if (settings.viewMode === 'week') {
      const curZjazd = currentWeekend || getNearestWeekend(settings.selectedDate, zjazdy)
      if (curZjazd) {
        const curIdx = zjazdy.findIndex((z) => z.number === curZjazd.number)
        if (curIdx > 0) {
          onUpdateSettings({ selectedDate: zjazdy[curIdx - 1].saturdayDate })
          return
        }
      }
      onUpdateSettings({ selectedDate: addDays(settings.selectedDate, -7) })
    } else if (settings.viewMode === 'month') {
      const prevDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1, 12, 0, 0)
      const ty = prevDate.getFullYear()
      const tm = prevDate.getMonth()
      const zjazdInMonth = zjazdy.find((z) => {
        const d = new Date(z.saturdayDate + 'T12:00:00')
        return d.getFullYear() === ty && d.getMonth() === tm
      })
      const pad = (n: number) => String(n).padStart(2, '0')
      onUpdateSettings({
        selectedDate: zjazdInMonth ? zjazdInMonth.saturdayDate : `${ty}-${pad(tm + 1)}-01`,
      })
    }
  }

  const handleNext = () => {
    if (settings.viewMode === 'day') {
      if (nextNonEmptyDate) {
        onUpdateSettings({ selectedDate: nextNonEmptyDate })
      } else if (nonEmptyDates.length === 0) {
        onUpdateSettings({ selectedDate: addDays(settings.selectedDate, 1) })
      }
    } else if (settings.viewMode === 'week') {
      const curZjazd = currentWeekend || getNearestWeekend(settings.selectedDate, zjazdy)
      if (curZjazd) {
        const curIdx = zjazdy.findIndex((z) => z.number === curZjazd.number)
        if (curIdx >= 0 && curIdx < zjazdy.length - 1) {
          onUpdateSettings({ selectedDate: zjazdy[curIdx + 1].saturdayDate })
          return
        }
      }
      onUpdateSettings({ selectedDate: addDays(settings.selectedDate, 7) })
    } else if (settings.viewMode === 'month') {
      const nextDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1, 12, 0, 0)
      const ty = nextDate.getFullYear()
      const tm = nextDate.getMonth()
      const zjazdInMonth = zjazdy.find((z) => {
        const d = new Date(z.saturdayDate + 'T12:00:00')
        return d.getFullYear() === ty && d.getMonth() === tm
      })
      const pad = (n: number) => String(n).padStart(2, '0')
      onUpdateSettings({
        selectedDate: zjazdInMonth ? zjazdInMonth.saturdayDate : `${ty}-${pad(tm + 1)}-01`,
      })
    }
  }

  const handleToday = () => {
    onUpdateSettings({ selectedDate: getTodayString() })
  }

  const handleSelectZjazd = (zjazd: WeekendZjazd) => {
    onUpdateSettings({ selectedDate: zjazd.saturdayDate })
    setShowZjazdPicker(false)
  }

  // Calculate total duration in this period
  const totalMinutes = periodSessions.reduce((acc, s) => acc + s.durationMinutes, 0)
  const totalHours = Math.floor(totalMinutes / 60)
  const remainingMins = totalMinutes % 60

  // Display label based on view mode
  let periodLabel = ''
  if (settings.viewMode === 'day') {
    periodLabel = formatDayFull(settings.selectedDate)
  } else if (settings.viewMode === 'week') {
    if (currentWeekend) {
      periodLabel = `Tydzień ${currentWeekend.number} • ${formatWeekendLabel(
        currentWeekend.fridayDate,
        currentWeekend.sundayDate
      )}`
    } else {
      const fri = addDays(settings.selectedDate, -1)
      const sun = addDays(settings.selectedDate, 1)
      periodLabel = `Weekend ${formatWeekendLabel(fri, sun)}`
    }
  } else {
    periodLabel = formatMonthYear(currentDate.getFullYear(), currentDate.getMonth())
  }

  return (
    <div
      style={{
        maxWidth: '1400px',
        margin: '12px auto 0 auto',
        padding: '0 16px',
      }}
    >
      <div className="apple-card nav-toolbar-card">
        {/* Navigation Buttons: Wstecz, Dzisiaj, Dalej & Zjazd Dropdown */}
        <div className="nav-toolbar-top-row">
          {/* Navigation Buttons: Wstecz, Dzisiaj, Dalej */}
          <div className="nav-btn-group">
            <button
              type="button"
              className="apple-btn nav-btn-item"
              onClick={handlePrev}
              disabled={isPrevDisabled}
              style={{ opacity: isPrevDisabled ? 0.4 : 1, cursor: isPrevDisabled ? 'not-allowed' : 'pointer' }}
              title={isPrevDisabled ? 'Brak wcześniejszych dni z zajęciami' : 'Poprzedni'}
            >
              <ChevronLeft size={16} />
              <span className="hide-on-mobile">Wstecz</span>
            </button>

            <button
              type="button"
              className="apple-btn nav-btn-item nav-btn-today"
              onClick={handleToday}
              title="Przejdź do dzisiaj"
            >
              Dzisiaj
            </button>

            <button
              type="button"
              className="apple-btn nav-btn-item"
              onClick={handleNext}
              disabled={isNextDisabled}
              style={{ opacity: isNextDisabled ? 0.4 : 1, cursor: isNextDisabled ? 'not-allowed' : 'pointer' }}
              title={isNextDisabled ? 'Brak późniejszych dni z zajęciami' : 'Dalej'}
            >
              <span className="hide-on-mobile">Dalej</span>
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Quick Zjazd Jump Dropdown */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="apple-btn apple-btn-secondary"
              onClick={() => setShowZjazdPicker(!showZjazdPicker)}
              style={{
                padding: '6px 12px',
                fontSize: '13px',
                fontWeight: 500,
                whiteSpace: 'nowrap',
              }}
              title="Wybierz tydzień"
            >
              <Bookmark size={14} color="var(--apple-purple)" />
              <span>{currentWeekend ? `Tydzień ${currentWeekend.number}` : 'Wybierz tydzień'}</span>
            </button>

            {showZjazdPicker && (
              <>
                <div
                  style={{
                    position: 'fixed',
                    inset: 0,
                    zIndex: 90,
                  }}
                  onClick={() => setShowZjazdPicker(false)}
                />
                <div className="apple-card animate-scale-up zjazd-picker-dropdown">
                  <div
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--text-secondary)',
                      padding: '4px 8px 8px 8px',
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    Harmonogram tygodni (Semestr Zimowy)
                  </div>
                  {zjazdy.map((z) => {
                    const isSelected = currentWeekend?.number === z.number
                    return (
                      <button
                        key={z.number}
                        type="button"
                        onClick={() => handleSelectZjazd(z)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          padding: '8px 10px',
                          borderRadius: 'var(--radius-xs)',
                          fontSize: '13px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: isSelected ? 'var(--bg-pill)' : 'transparent',
                          color: isSelected ? 'var(--apple-blue)' : 'var(--text-primary)',
                          fontWeight: isSelected ? 600 : 400,
                          margin: '2px 0',
                        }}
                      >
                        <div>
                          <div>Tydzień {z.number}</div>
                          <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                            {formatWeekendLabel(z.fridayDate, z.sundayDate)}
                          </div>
                        </div>
                        {isSelected && <Sparkles size={14} color="var(--apple-blue)" />}
                      </button>
                    )
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Center/Right: Current Period Title & Summary */}
        <div className="nav-toolbar-period-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <CalendarDays size={17} color="var(--apple-blue)" />
            <span
              style={{
                fontSize: '14px',
                fontWeight: 600,
                color: 'var(--text-primary)',
                whiteSpace: 'nowrap',
              }}
            >
              {periodLabel}
            </span>
          </div>

          {/* Quick period summary pill */}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '12px',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-pill)',
              padding: '3px 10px',
              borderRadius: 'var(--radius-pill)',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <span>
              <strong>{periodSessions.length}</strong> {periodSessions.length === 1 ? 'zajęcia' : 'zajęć'}
            </span>
            {totalMinutes > 0 && (
              <>
                <span>•</span>
                <Clock size={12} />
                <span>
                  {totalHours > 0 ? `${totalHours}h ` : ''}
                  {remainingMins > 0 ? `${remainingMins}m` : ''}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .nav-toolbar-card {
          padding: 12px 18px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }
        .nav-toolbar-top-row {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .nav-toolbar-period-row {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .zjazd-picker-dropdown {
          position: absolute;
          top: 100%;
          left: 0;
          margin-top: 6px;
          width: 280px;
          max-height: 340px;
          overflow-y: auto;
          z-index: 100;
          padding: 8px;
          box-shadow: var(--shadow-lg);
        }
        /* Desktop: Separate individual pills */
        .nav-btn-group {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: transparent;
          padding: 0;
        }
        .nav-btn-item {
          background-color: var(--bg-pill);
          color: var(--apple-blue);
          border-radius: var(--radius-sm);
          padding: 6px 12px;
          font-size: 13px;
          font-weight: 500;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: all 0.15s ease;
        }
        .nav-btn-item:hover {
          background-color: var(--border-subtle);
        }
        .nav-btn-today {
          font-weight: 600;
          padding: 6px 14px;
        }

        @media (max-width: 680px) {
          .nav-btn-group {
            background-color: var(--bg-pill) !important;
            border-radius: var(--radius-sm) !important;
            padding: 2px !important;
            gap: 0 !important;
          }
          .nav-btn-item {
            background: transparent !important;
            border-radius: var(--radius-xs) !important;
            padding: 6px 10px !important;
            gap: 0 !important;
          }
          .nav-btn-item .hide-on-mobile {
            display: none !important;
          }
          .nav-btn-item:hover {
            background-color: var(--border-subtle) !important;
          }
          .nav-btn-today {
            padding: 6px 12px !important;
          }
          .nav-toolbar-card {
            padding: 10px 12px !important;
            flex-direction: column !important;
            align-items: stretch !important;
            gap: 10px !important;
          }
          .nav-toolbar-top-row {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            width: 100% !important;
          }
          .nav-toolbar-period-row {
            display: flex !important;
            align-items: center !important;
            justify-content: space-between !important;
            width: 100% !important;
          }
          .zjazd-picker-dropdown {
            left: auto !important;
            right: 0 !important;
            max-width: calc(100vw - 32px) !important;
          }
        }
      `}</style>
    </div>
  )
}
