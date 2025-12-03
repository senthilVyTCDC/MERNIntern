# Design Guidelines: Real-Time Chat Application

## Design Approach
**Reference-Based Approach** drawing inspiration from modern messaging platforms: Discord's organization patterns, Telegram's clean message bubbles, and Slack's efficient workspace layout. Focus on clarity, readability, and instant visual hierarchy for real-time communication.

## Core Design Principles
1. **Conversation-First**: Messages are the hero - everything else supports them
2. **Instant Clarity**: User status, read receipts, and typing indicators must be immediately obvious
3. **Spatial Efficiency**: Maximize message visibility while maintaining comfortable reading

---

## Layout System

### Primary Structure (Desktop)
Three-column layout with fixed widths:
- **Left Sidebar** (280px fixed): Chat/contact list with search
- **Main Chat Area** (flex-1): Message thread with input at bottom
- **Right Panel** (320px, collapsible): User profile, chat settings, media gallery

### Mobile Adaptation
Single-column stack with slide-over panels and bottom navigation tabs

### Spacing Primitives
Use Tailwind units: **2, 3, 4, 6, 8** for consistent rhythm
- Message spacing: space-y-3 between messages, space-y-6 between date dividers
- Container padding: p-4 for chat containers, p-6 for sidebars
- Component margins: mb-2 for tight grouping, mb-4 for section separation

---

## Typography Hierarchy

### Font Selection
- **Primary**: Inter or DM Sans via Google Fonts CDN (clean, readable at small sizes)
- **Monospace**: JetBrains Mono for code snippets, file names

### Type Scale
- Chat names/headers: text-base font-semibold
- Message content: text-sm font-normal leading-relaxed
- Timestamps: text-xs font-medium
- Input placeholder: text-sm font-normal
- User status: text-xs font-medium uppercase tracking-wide

---

## Component Library

### Chat List Item
- Avatar (40px circle) with online indicator dot (8px absolute positioned)
- Two-line layout: Name + last message preview (truncated)
- Timestamp aligned right, unread badge (pill shape with count)
- Hover state: subtle background shift

### Message Bubbles
- **Own messages**: Aligned right, max-width-md, rounded-2xl (sharp corner bottom-right)
- **Other messages**: Aligned left, max-width-md, rounded-2xl (sharp corner bottom-left)
- Message metadata below bubble: timestamp + read receipt icons (text-xs)
- Avatar shown only for first message in consecutive group

### File Attachments
- **Images/Videos**: Rounded corners (rounded-lg), max-width-sm, clickable lightbox
- **Documents**: Icon + filename + size, download button
- **Upload preview**: Thumbnail grid with remove buttons before sending

### Input Area
- Fixed bottom position with backdrop blur
- Auto-expanding textarea (min 48px height, max 120px)
- Icon buttons inline: attachment (paperclip), emoji, send
- File upload drag-drop overlay when dragging files over chat area

### Typing Indicator
- Animated three-dot pulse below last message
- Shows "[User] is typing..." in subtle text

### Date Dividers
- Centered text with horizontal lines extending left/right
- Sticky positioning when scrolling through history

### User Profile Panel
- Large avatar (120px) at top
- Editable fields: bio, status, email
- Media gallery grid below (3 columns)
- Logout button at bottom

### Empty States
- Centered illustration or icon
- Helpful text for: no chats yet, no messages, search no results

---

## Navigation & Controls

### Top Bar (Chat Area)
- Chat name/participant names (bold)
- Participant count for groups
- Search messages icon, info panel toggle, options menu (3-dot)

### Search Functionality
- Search bar at top of chat list with icon
- Instant filter results, highlight matching text

### Context Menus
- Right-click on messages: Delete, Copy, Reply (future)
- Click on avatar: View profile, Send message

---

## Real-time Indicators

### Online Status
- 8px dot: positioned absolute on avatar bottom-right
- States visible through distinct patterns

### Read Receipts
- Icon system below sent messages showing delivery/read state
- Batch display for group chats (e.g., "Read by 3")

### Message States
- Sending: subtle indicator
- Sent: checkmark
- Failed: retry button with alert styling

---

## Authentication Pages

### Layout
- Centered card (max-w-md) on clean background
- Logo/app name at top
- Form fields with clear labels above inputs
- Primary action button (full width)
- Secondary link below (e.g., "Don't have an account? Register")
- Input fields: h-12, rounded-lg, px-4

---

## Accessibility Implementation

### Form Inputs
- All inputs have visible labels (not just placeholders)
- Focus states with clear outline (ring-2)
- Error messages below fields in accessible markup
- Button states clearly differentiated

### Keyboard Navigation
- Tab order follows conversation flow
- Enter sends message, Shift+Enter for new line
- Escape closes modals/panels

---

## Icons
**Heroicons** via CDN (outline style for navigation, solid for status indicators)
- chat-bubble-left-right, user-circle, paperclip, photo, document-text, magnifying-glass, ellipsis-vertical

---

## Images
No hero images required. User-generated content only:
- **Profile avatars**: User uploads, 40px–120px circles with fallback initials
- **Message attachments**: Inline thumbnails with lightbox view
- **Empty state illustrations**: Simple line art icons (can use Heroicons at large scale)

---

## Animation Principles
**Minimal and purposeful:**
- Message send: subtle slide-up fade-in (150ms)
- Panel transitions: slide from side (200ms ease-out)
- Typing indicator: gentle pulse animation
- NO scroll-triggered animations, NO decorative motion

---

## Responsive Breakpoints
- Mobile: < 768px (single column, bottom nav)
- Tablet: 768px–1024px (two-column, collapsible sidebar)
- Desktop: > 1024px (three-column full layout)