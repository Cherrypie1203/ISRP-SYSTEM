// Consistent line-icon set (stroke-based, 24x24 grid, 2px stroke) used
// across the whole app in place of emoji, so iconography reads as one
// deliberate style and renders identically on every OS. Each icon accepts
// `size` and `className`, and is decorative (aria-hidden) unless `title`
// is given.
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }

function make(paths, defaultSize = 18) {
  function Icon({ size = defaultSize, className, title, style }) {
    return (
      <svg
        width={size} height={size} viewBox="0 0 24 24" className={['icon', className].filter(Boolean).join(' ')}
        style={style} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title} {...base}
      >
        {paths}
      </svg>
    )
  }
  return Icon
}

// ---- navigation / layout ----
export const DashboardIcon = make(<><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></>)
export const FolderIcon = make(<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />)
export const PlusIcon = make(<path d="M12 5v14M5 12h14" />)
export const SendIcon = make(<><path d="M22 2 11 13" /><path d="M22 2 15 22l-4-9-9-4 20-7Z" /></>)
export const BarChartIcon = make(<><path d="M3 3v18h18" /><path d="M7 15v3M12 10v8M17 6v12" /></>)
export const UsersIcon = make(<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5" /><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18.5 14.8c1.6.8 2.7 2.6 3 5.2" /></>)
export const KeyIcon = make(<><circle cx="7.5" cy="15.5" r="4.5" /><path d="m11 12 9-9M17 6l3 3M14.5 8.5l2 2" /></>)
export const ShieldIcon = make(<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />)
export const UserIcon = make(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4.2-6.5 8-6.5s7 2.5 8 6.5" /></>)
export const LogOutIcon = make(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5M21 12H9" /></>)
export const BellIcon = make(<><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" /></>)
export const MenuIcon = make(<path d="M3 6h18M3 12h18M3 18h18" />)
export const InboxIcon = make(<><path d="M22 12h-6l-2 3h-4l-2-3H2" /><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6l3.5-7Z" /></>, 36)

// ---- documents / actions ----
export const FileTextIcon = make(<><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-6-6Z" /><path d="M14 3v6h6M8 13h8M8 17h6" /></>, 16)
export const DownloadIcon = make(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5M12 15V3" /></>, 16)
export const UploadIcon = make(<><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></>, 16)
export const PrinterIcon = make(<><path d="M6 9V3h12v6" /><rect x="3" y="9" width="18" height="8" rx="2" /><path d="M6 14h12v7H6z" /></>, 16)
export const SearchIcon = make(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>, 16)
export const FlagIcon = make(<><path d="M4 22V4" /><path d="M4 4h13l-2.5 4L17 12H4" /></>, 14)
export const PaperclipIcon = make(<path d="m21 11-9 9a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3" />)
export const SaveIcon = make(<><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><path d="M17 21v-8H7v8M7 3v5h8" /></>, 16)
export const LockIcon = make(<><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>, 16)
export const CameraIcon = make(<><path d="M3 8a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Z" /><circle cx="12" cy="13" r="3.5" /></>, 16)
export const MailIcon = make(<><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m2 6 10 7 10-7" /></>, 16)
export const RefreshIcon = make(<><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" /><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" /></>, 16)
export const TrashIcon = make(<><path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /></>, 16)
export const ExternalIcon = make(<><path d="M14 3h7v7M21 3 10 14" /><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" /></>, 14)
export const ArrowLeftIcon = make(<path d="M19 12H5M12 19l-7-7 7-7" />, 16)
export const ArrowRightIcon = make(<path d="M5 12h14M12 5l7 7-7 7" />, 16)
export const ChevronDownIcon = make(<path d="m6 9 6 6 6-6" />, 16)
export const ChevronUpIcon = make(<path d="m18 15-6-6-6 6" />, 16)

// ---- status ----
export const CheckCircleIcon = make(<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>)
export const AlertIcon = make(<><path d="M10.3 3.9 2.4 18a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>, 16)
export const InfoIcon = make(<><circle cx="12" cy="12" r="9" /><path d="M12 16v-4M12 8h.01" /></>, 16)
export const RotateIcon = make(<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /></>)
export const TrendingUpIcon = make(<><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>)
export const ReturnIcon = make(<><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></>)
export const PartyIcon = make(<><path d="M4 20 9 7l8 8-13 5Z" /><path d="M14 4v.01M19 9v.01M18 3l-1 3M21 6l-3 1M15 9l3-3" /></>, 36)

// ---- workflow stages / institutions ----
export const EditIcon = make(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5Z" /></>, 15)
export const LandmarkIcon = make(<><path d="M3 21h18M5 21V11M9.5 21V11M14.5 21V11M19 21V11" /><path d="M2 11 12 4l10 7H2Z" /></>, 15)
export const BuildingIcon = make(<><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M9 21v-4h6v4M8 7h.01M12 7h.01M16 7h.01M8 11h.01M12 11h.01M16 11h.01" /></>, 15)
export const ClipboardIcon = make(<><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V3h6v1M9 11l2 2 4-4M9 17h6" /></>, 15)
export const CalculatorIcon = make(<><rect x="5" y="2" width="14" height="20" rx="2" /><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 19h.01M12 19h4" /></>, 15)
export const TrophyIcon = make(<><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>, 15)
export const GraduationIcon = make(<><path d="M22 9 12 4 2 9l10 5 10-5Z" /><path d="M6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" /></>, 15)

// ---- pre-existing icons (landing / auth pages) ----
export const BookOpenIcon = make(<><path d="M2 5.5C4 4.2 7 4 12 5.5V19c-5-1.5-8-1.3-10 0V5.5Z" /><path d="M22 5.5C20 4.2 17 4 12 5.5V19c5-1.5 8-1.3 10 0V5.5Z" /></>)
export const XIcon = make(<path d="M18 6 6 18M6 6l12 12" />, 16)
export const EyeIcon = make(<><path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12Z" /><circle cx="12" cy="12" r="3" /></>)
export const EyeOffIcon = make(<><path d="M3 3l18 18" /><path d="M10.6 5.1A10.9 10.9 0 0 1 12 5c7 0 10.5 7 10.5 7a13.5 13.5 0 0 1-3.1 3.9M6.6 6.6C3.4 8.5 1.5 12 1.5 12s3.5 7 10.5 7a10.4 10.4 0 0 0 4.4-.9" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>)
export const TargetIcon = make(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /></>)
export const ZapIcon = make(<path d="M13 2 3 14h7l-1 8 12-14h-8l1-6Z" />)
export const CheckIcon = make(<path d="M20 6 9 17l-5-5" />, 14)
export const AwardIcon = make(<><circle cx="12" cy="8" r="5" /><path d="M8.5 12.5 7 22l5-3 5 3-1.5-9.5" /></>, 14)
