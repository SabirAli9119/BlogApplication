// Names are "group.setting", for example "notifications.comments".

export const FIELD_LABELS = {
  // "notifications.comments": "Comments on my stories",
};

export const FIELD_HINTS = {
  "privacy.allowLocationSharing":
    "Lets administrators with the right permission see your saved locations. It only works if you have also turned on location saving, you are told whenever it is used, and you can switch it off at any time.",
};

// Settings that are a choice between fixed words, for example
// "privacy.profileVisibility": ["public", "followers", "private"]
export const FIELD_OPTIONS = {};

// How a changed setting is sent: false = just that value, true = the whole group it belongs to
export const SEND_WHOLE_GROUP = false;

// Contact links people can add to their profile (they are only sent if filled in)
export const CONTACT_FIELDS = [
  { key: "website", label: "Website", placeholder: "https://example.com" },
  { key: "twitter", label: "X / Twitter", placeholder: "username" },
  { key: "github", label: "GitHub", placeholder: "username" },
  { key: "linkedin", label: "LinkedIn", placeholder: "username" },
];