export type RoleName = 'citizen' | 'officer' | 'admin' | 'super_admin';

export type ComplaintStatus =
    | 'pending'
    | 'verified'
    | 'in_progress'
    | 'on_hold'
    | 'resolved'
    | 'rejected';

export type ComplaintUrgency = 'low' | 'medium' | 'high' | 'critical';

export type ComplaintChannel =
    | 'web'
    | 'android_webview'
    | 'whatsapp'
    | 'telegram';

export type AttachmentType = 'complaint_evidence' | 'resolution_evidence';

export type Department = {
    id: number;
    name: string;
    code: string;
    description: string | null;
    is_active: boolean;
};

export type Region = {
    id: number;
    parent_id: number | null;
    type: 'kecamatan' | 'kelurahan';
    name: string;
    code: string | null;
};

export type ComplaintCategory = {
    id: number;
    department_id: number | null;
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
    default_urgency: ComplaintUrgency;
    is_active: boolean;
    department?: Department;
};

export type ComplaintLocation = {
    id: number;
    complaint_id: number;
    region_id: number | null;
    latitude: number;
    longitude: number;
    address_text: string;
    region?: Region;
};

export type ComplaintAttachment = {
    id: number;
    complaint_id: number;
    type: AttachmentType;
    url: string;
    mime_type: string;
    size_bytes: number;
    caption: string | null;
    created_at: string;
};

export type ComplaintHistoryItem = {
    id: number;
    complaint_id: number;
    from_status: ComplaintStatus | null;
    to_status: ComplaintStatus;
    actor_label: string;
    visibility: 'public' | 'internal';
    note: string | null;
    reason: string | null;
    estimated_follow_up_at: string | null;
    created_at: string;
};

export type Complaint = {
    id: number;
    ticket_number: string;
    title: string;
    description: string;
    status: ComplaintStatus;
    urgency: ComplaintUrgency;
    channel: ComplaintChannel;
    is_anonymous: boolean;
    is_overdue: boolean;
    sla_due_at: string | null;
    submitted_at: string;
    verified_at: string | null;
    resolved_at: string | null;
    rating: number | null;
    rating_feedback: string | null;
    duplicate_of_id: number | null;
    category?: ComplaintCategory;
    department?: Department;
    assigned_officer?: {
        id: number;
        name: string;
    } | null;
    location?: ComplaintLocation;
    attachments?: ComplaintAttachment[];
    histories?: ComplaintHistoryItem[];
    reporter?: {
        id: number;
        name: string;
    } | null;
};

export type PublicTrackingComplaint = Omit<Complaint, 'reporter'>;

export type AppNotification = {
    id: string;
    title: string;
    message: string;
    complaint_id: number | null;
    ticket_number: string | null;
    read_at: string | null;
    created_at: string;
};
