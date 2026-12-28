export const FIELD_TYPES = [
  "short_text",
  "long_text",
  "email",
  "phone",
  "number",
  "date",
  "single_choice",
  "multiple_choice",
  "dropdown",
  "rating",
  "nps",
  "file_upload",
  "section_heading",
  "page_break",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

export const CHOICE_FIELD_TYPES: FieldType[] = [
  "single_choice",
  "multiple_choice",
  "dropdown",
];

export const NON_INPUT_FIELD_TYPES: FieldType[] = [
  "section_heading",
  "page_break",
];

export interface FieldOption {
  id: string;
  label: string;
  value: string;
}

export interface FieldConfig {
  options?: FieldOption[];
  maxRating?: number;
  ratingIcon?: "star" | "heart" | "thumb";
  npsLabels?: { low?: string; high?: string };
  multiline?: boolean;
  acceptTypes?: string[];
  headingLevel?: "h1" | "h2" | "h3";
}

export interface FieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  patternMessage?: string;
  customMessage?: string;
}

export type LogicOperator =
  | "equals"
  | "not_equals"
  | "contains"
  | "not_contains"
  | "is_empty"
  | "is_not_empty"
  | "greater_than"
  | "less_than";

export type LogicAction = "show" | "hide" | "go_to_step" | "end_form";

export interface LogicRule {
  id: string;
  sourceFieldId: string;
  operator: LogicOperator;
  value?: string | number | boolean;
  action: LogicAction;
  targetStep?: number;
}

export interface FormFieldDef {
  id: string;
  type: FieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  position: number;
  step: number;
  config: FieldConfig;
  validation: FieldValidation;
  logic: LogicRule[];
}

export interface FormSettings {
  multiStep: boolean;
  showProgressBar: boolean;
  showQuestionNumbers: boolean;
  allowMultipleSubmissions: boolean;
  thankYouMessage: string;
  redirectUrl?: string;
  closedMessage?: string;
  submitButtonText?: string;
}

/** Server-only access fields that affect public availability. */
export interface FormAccess {
  hasPassword: boolean;
  expiresAt: number | null;
  responseLimit: number | null;
  collectEmail: boolean;
}

export type PublicAccessState =
  | "ok"
  | "not_found"
  | "expired"
  | "limit_reached"
  | "password_required";

export interface FormTheme {
  primaryColor: string;
  backgroundColor: string;
  font: string;
}

export interface FormSchema {
  title: string;
  description?: string;
  settings: FormSettings;
  theme: FormTheme;
  fields: FormFieldDef[];
}

export const DEFAULT_SETTINGS: FormSettings = {
  multiStep: false,
  showProgressBar: true,
  showQuestionNumbers: false,
  allowMultipleSubmissions: true,
  thankYouMessage: "Thanks for submitting! We've received your response.",
  closedMessage:
    "This form is no longer accepting responses. Please reach out if you need help.",
  submitButtonText: "Submit",
};

export const DEFAULT_THEME: FormTheme = {
  primaryColor: "#0a0a0a",
  backgroundColor: "#ffffff",
  font: "Inter",
};

export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  phone: "Phone",
  number: "Number",
  date: "Date",
  single_choice: "Pick one",
  multiple_choice: "Pick some",
  dropdown: "Dropdown",
  rating: "Rating",
  nps: "Score",
  file_upload: "File upload",
  section_heading: "Heading",
  page_break: "New page",
};

export interface FormSummary {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  status: "draft" | "published" | "archived";
  createdAt: number;
  updatedAt: number;
  publishedAt: number | null;
  responseCount: number;
  viewCount: number;
  /** The form's own color, and enough of it to draw a small sheet. */
  color: string;
  questionCount: number;
  firstQuestions: { type: FieldType; label: string }[];
}

export interface PublicFormPayload {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  settings: FormSettings;
  theme: FormTheme;
  fields: FormFieldDef[];
  collectEmail: boolean;
}
