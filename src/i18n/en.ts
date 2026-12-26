import type { Dictionary } from "./fr";

export const en: Dictionary = {
  nav: {
    home: "Home", biography: "Biography", music: "Music and video", discography: "Discography", news: "News", events: "Events",
    booking: "Booking", gallery: "Gallery", press: "Partners and press", contact: "Contact",
    legal: "Legal notice", privacy: "Privacy policy", newsletter: "Newsletter",
  },
  common: {
    menu: "Menu", close: "Close", skip: "Skip to content", language: "Lire en français", all: "All", search: "Search",
    filter: "Filter", reset: "Reset", previous: "Previous", next: "Next", read: "Read the story", listen: "Listen", viewAlbum: "View album",
    seeAll: "See all", back: "Back", share: "Share", copyLink: "Copy link", copied: "Link copied", required: "required",
    noResult: "Nothing matches this search", placeholder: "Temporary artwork", play: "Play video", page: "Page",
    notFoundTitle: "This page isn’t on the bill", notFoundText: "The address may have changed, the rest of the stage is open",
    errorTitle: "Something went wrong", errorText: "The page failed to load, try again in a moment", retry: "Try again",
    sending: "Sending…", offline: "Sending failed, check your connection and try again", follow: "Follow",
    photoPending: "Official photograph to come", drag: "Scroll through the albums", rights: "All rights reserved",
  },
  home: {
    discover: "Enter his world", booking: "Professional booking", bio: "Read the biography",
    discography: "The record crate", discographyText: "More than forty years of recordings, solo and with Quartier Latin",
    news: "News", events: "Upcoming dates", gallery: "In pictures",
    bookingTitle: "Book Koffi Olomidé",
    bookingText: "Concerts, festivals, private shows and collaborations, every request gets a reference and goes straight to management",
    bookingCta: "Submit a request",
  },
  music: {
    lead: "Videos from his official channel and all his music, right here", videos: "The videos", channel: "Subscribe on YouTube", listen: "Listen", allAlbums: "Full discography",
    spotify: "Open the player", spotifyNote: "The Spotify player may set its own cookies", accounts: "His official accounts",
  },
  biography: {
    title: "Biography", lead: "From Kinshasa to the world", timeline: "Timeline", timelineAll: "Full journey", milestone: "Milestones",
    collaboration: "Collaborations", award: "Awards", none: "Nothing published in this category yet",
  },
  discography: {
    title: "Discography", searchLabel: "Album or track title", year: "Year", allYears: "All years", type: "Format",
    types: { SOLO: "Album", GROUP: "Quartier Latin album", COLLABORATION: "Joint album", SINGLE: "Single and maxi-single", COMPILATION: "Compilation" },
    tabs: { all: "All", albums: "Albums", singles: "Singles", compilations: "Compilations" },
    count: "releases", tracks: "Tracks", noTracks: "The track list will be published soon",
    noLinks: "Official listening links will be added soon", listenOn: "Listen on", label: "Label", with: "With", others: "From the same period",
  },
  news: {
    title: "News", searchLabel: "Search the news", categories: "Categories", empty: "No news published yet",
    emptyText: "Join the newsletter to receive the next announcement", related: "Read next", published: "Published",
  },
  events: {
    title: "Events", upcoming: "Upcoming", past: "Past", country: "Country", allCountries: "All countries", from: "From", to: "Until",
    empty: "No dates announced yet", emptyText: "New concerts will be published here first", emptyPast: "No past events in the calendar",
    cancelled: "Cancelled", details: "View event", tickets: "Tickets", organizer: "Organiser", venue: "Venue", date: "Date", time: "Time", place: "Location",
    poster: "Official poster", buy: "Buy", ticketNote: "Tickets are sold by the organiser’s ticketing partner, you are leaving the official site",
    noTickets: "Tickets are not on sale yet", onRequest: "Price provided by the organiser",
    availability: { AVAILABLE: "Available", LIMITED: "Last tickets", SOLD_OUT: "Sold out", NOT_ON_SALE: "Not on sale yet" },
  },
  booking: {
    title: "Professional booking", lead: "For promoters, festivals, companies and producers",
    text: "Describe your project precisely: the date, location and budget help management review it faster",
    steps: ["You submit the request and receive a reference", "Management reviews the date, location and budget", "You are contacted about next steps"],
    you: "You", project: "Your project", fullName: "Full name", organization: "Company or organisation", email: "Email address", phone: "Phone",
    phoneHint: "Include the country code, for example +243", whatsapp: "WhatsApp", country: "Country", city: "City", serviceType: "Type of performance", eventDate: "Preferred date",
    venue: "Event venue", budget: "Estimated budget", budgetHint: "Specify the currency", description: "Project description",
    descriptionHint: "Expected audience, duration, technical setup, context…", choose: "Choose",
    services: { concert: "Concert", festival: "Festival", private: "Private show", corporate: "Corporate event", collaboration: "Artistic collaboration", other: "Other" },
    consent: "I agree that management may use this information to review my request", submit: "Send request",
    done: "Request saved", doneText: "Your request is with management, keep this reference for all correspondence", doneMail: "An acknowledgement is on its way to", reference: "Reference", another: "Submit another request",
  },
  gallery: { title: "Gallery", empty: "The official gallery will open with the first authorised images", emptyCategory: "No media in this category", viewer: "Viewer", videoNote: "Playing loads the video service’s player, which may set its own cookies" },
  press: {
    title: "Partners and press", lead: "Resources and contacts for the press and professionals", partners: "Official partners", kit: "Press kit", releases: "Press releases",
    photos: "Official photographs", download: "Download", open: "Open", none: "No documents published yet", nonePartners: "Official partners will be presented here",
    requests: "Interview or partnership", requestsText: "Your message goes straight to the right team", visit: "Visit website",
  },
  contact: {
    title: "Contact", lead: "A question, a project, a press request", topic: "Subject", topics: { GENERAL: "General question", INTERVIEW: "Interview request", PARTNERSHIP: "Partnership request" },
    name: "Name", organization: "Media or organisation", email: "Email address", message: "Message", submit: "Send message", done: "Message sent", doneText: "Thank you, your message has reached the team",
    bookingHint: "For a concert or performance, use the booking form", direct: "Official contact", noDirect: "Direct contact details will be published by management, the form already works",
  },
  newsletter: {
    title: "Stay in the inner circle", text: "Concerts, releases and official announcements, nothing else", label: "Your email address", submit: "Subscribe",
    consent: "I agree to receive the official newsletter, I can unsubscribe at any time",
    done: "Check your inbox and confirm your subscription", donePending: "Subscription saved, it becomes active once confirmed by email",
    confirmTitle: "Confirm your subscription", confirmText: "One last step to receive the official newsletter", confirm: "Confirm", confirmed: "Your subscription is confirmed",
    leaveTitle: "Unsubscribe", leaveText: "You will no longer receive the official newsletter", leave: "Unsubscribe", left: "You are unsubscribed", invalid: "This link is invalid or has expired",
  },
  legal: { photos: "Photo credits", pending: "This text must be supplied and approved by management before launch" },
  errors: {
    required: "This field is required", email: "Enter a valid email address", phone: "Enter a valid number with its country code", short: "Please add a little more detail", long: "This text is too long",
    date: "Choose a future date", consent: "Your agreement is needed to send this", choice: "Choose an option", check: "Some fields need correcting", rate: "Too many submissions in a short time, try again later", server: "Saving failed, nothing was sent, try again in a moment",
  },
};
