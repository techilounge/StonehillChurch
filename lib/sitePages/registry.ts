import type { SiteButton, SiteHero, SiteSection, FieldValue, ButtonStyle } from "./types";

/**
 * Every built-in page of the public site. Each entry is the page's route, its
 * Pages record identity and the content the page shows when its record has
 * not been edited. The defaults are the exact copy the pages showed before
 * they were managed in Pages; seeding a record copies them unchanged.
 */

export type SitePageKind = "page" | "template" | "global";

export type SitePageDef = {
  key: string;
  kind: SitePageKind;
  /** Public route; templates use the Next.js pattern, e.g. /events/[slug]. */
  route: string;
  /** Pages record slug. Never served by the catch-all route. */
  slug: string;
  /** Record title shown in the admin list. */
  title: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  /** Search engines may follow links but not list the page. */
  noIndexFollow?: boolean;
  /** Hero banner content, or null when the page has none of its own. */
  hero: SiteHero | null;
  sections: SiteSection[];
  /** Section ids that cannot be hidden or removed (forms, lists, main content). */
  requiredSections: string[];
  /** Section ids that must stay first (the section the hero overlaps). */
  pinnedFirst?: string;
  /** Editors may add text, image, card, CTA and FAQ sections. */
  allowAddSections: boolean;
  /** Unpublishing would take the route offline; false for pages the site cannot do without. */
  canUnpublish: boolean;
  /** Which public form the page's form section shows. */
  form?: "volunteer" | "prayer" | "announcement" | "maintenance" | "membership" | "contact" | "visit";
  /** SEO and hero come from each item, not the record (detail templates). */
  itemDriven?: boolean;
  /** Existing Pages record ids that become this page's record when seeding. */
  adoptRecordId?: string;
  /** Old slugs that should redirect to the route. */
  previousSlugs?: string[];
};

const hero = (title: string, subtitle: string): SiteHero => ({ title, subtitle, imageUrl: "", imageAlt: "" });
const btn = (label: string, href: string, style: ButtonStyle = "primary"): SiteButton => ({ label, href, style });
const sec = (id: string, type: string, variant: string | undefined, fields: Record<string, FieldValue>): SiteSection =>
  variant ? { id, type, variant, fields } : { id, type, fields };

const locationMap = () =>
  sec("location", "locationMap", undefined, {
    heading: "Location & Service Times",
    intro: "We'd love to have you worship with us. Join us this weekend.",
    addressLabel: "Address",
    serviceTimesLabel: "Service Times",
    directionsLabel: "Get Directions",
    mapHeading: "View Interactive Map",
    loadMapLabel: "Load Map",
  });

const formSection = (variant: "standard" | "quote" | "notice", fields: Record<string, FieldValue>) => sec("form", "formSection", variant, fields);

export const SITE_PAGES: SitePageDef[] = [
  {
    key: "home",
    kind: "page",
    route: "/",
    slug: "home",
    title: "Home",
    description: "The home page.",
    seoTitle: "Stonehill Seventh-day Adventist Church",
    seoDescription: "A welcoming Seventh-day Adventist church community.",
    hero: null,
    adoptRecordId: "home",
    previousSlugs: ["home1"],
    sections: [
      sec("slideshow", "heroCarousel", undefined, {}),
      sec("quick-links", "quickLinks", undefined, {
        eyebrow: "Connect",
        heading: "Quick Links",
        items: [
          { title: "Plan Your Visit", href: "/plan-your-visit", icon: "MapPin", description: "Join us this Sabbath" },
          { title: "Watch Live", href: "/live", icon: "Video", description: "Stream our service" },
          { title: "Latest Sermons", href: "/sermons", icon: "BookOpen", description: "Catch up on messages" },
          { title: "Prayer Request", href: "/prayer-request", icon: "HeartHandshake", description: "How can we pray for you?" },
          { title: "Church Bulletin", href: "/church-bulletin", icon: "FileText", description: "This week's updates" },
          { title: "Give Online", href: "/give", icon: "CreditCard", description: "Support our ministry" },
        ],
      }),
      sec("welcome", "welcome", undefined, {
        eyebrow: "Welcome",
        heading: "Welcome to Stonehill Seventh-day Adventist Church",
        paragraph:
          "We're a vibrant community of believers in Pflugerville, TX. We invite you to join us as we worship the Lord, nurture one another, and selflessly serve our neighbors. Our Saturday worship services provide an uplifting experience focused on biblical teaching, inspirational music, and heartfelt prayer. We offer a variety of ministries and spiritual growth opportunities for children, youth, adults, and seniors.",
        buttons: [btn("Plan Your Visit", "/plan-your-visit"), btn("Learn More About Us", "/about", "outline")],
        rightParagraph1:
          "Welcome Home to Stonehill. We are grateful you have taken a moment to visit us online. Whether you are a long-time member, a returning friend, or someone exploring faith for the first time, please know you are warmly welcomed here.",
        rightParagraph2:
          "One of our greatest blessings is the beautiful diversity of our church family. Our members represent more than 50 countries now living in the United States, united by one faith, one hope, and one Savior. At Stonehill, we celebrate our multicultural community as a reflection of God's kingdom and His love for all people.",
        readMore: { label: "Read More", href: "/about" },
      }),
      sec("this-sabbath", "thisSabbath", undefined, {
        heading: "This Sabbath at Stonehill",
        intro: "Join us every Saturday for worship, study, and community.",
        items: [
          { title: "Breakfast Service", time: "breakfast_service", icon: "Coffee", highlight: "no", text: "Share a simple meal and warm conversation with the church family before worship." },
          { title: "Sabbath School", time: "sabbath_school", icon: "Users", highlight: "no", text: "Bible study groups for all ages. Come discover and discuss God's word together." },
          { title: "Divine Worship", time: "divine_worship", icon: "MapPin", highlight: "yes", text: "Our main worship service featuring uplifting music, prayer, and a biblical message." },
          { title: "Fellowship Meal", time: "fellowship_meal", icon: "Coffee", highlight: "no", text: "Join us for a vegetarian potluck meal after the service. Guests are always welcome!" },
        ],
      }),
      sec("latest-sermon", "latestSermon", undefined, {
        heading: "Watch Our Latest Sermon",
        text: "Can't make it in person? You can still be part of our worship experience. Watch our latest message or join us live every Sabbath morning.",
        liveButtonLabel: "Watch Live",
        browseButton: { label: "Browse Sermon Library", href: "/sermons" },
        emptyHeading: "Latest Sermon",
        emptyText: "Sermons coming soon.",
      }),
      sec("ministries", "ministriesPreview", undefined, {
        heading: "Find Your Place",
        text: "There's a place for everyone at Stonehill. Browse our featured ministries below or explore all the ways you can get connected.",
        viewAll: { label: "View All Ministries", href: "/ministries" },
        emptyText: "We have ministries for every age and stage of life. Discover how you can get involved, grow in your faith, and serve others.",
        emptyButton: { label: "Explore All Ministries", href: "/ministries" },
      }),
      sec("events", "eventsPreview", undefined, {
        heading: "Upcoming Events",
        text: "Stay connected with our church family. Check out what's happening this month and RSVP to let us know you're coming.",
        viewAll: { label: "View Full Calendar", href: "/events" },
        emptyText: "No upcoming events listed at this time. Please check back later or view our full calendar.",
      }),
      sec("announcements", "announcementsPreview", undefined, {
        heading: "Announcements",
        text: "News and updates from our church family.",
        viewAll: { label: "All Announcements", href: "/announcements" },
      }),
      sec("connect", "connectCards", undefined, {
        heading: "Let's Connect",
        intro: "We're here for you. Whether you need prayer, want to serve, or just have a question, we'd love to hear from you.",
        items: [
          { title: "Prayer Request", text: "We believe in the power of prayer. Let our team pray for your specific needs this week.", href: "/prayer-request", icon: "Heart", color: "red" },
          { title: "Contact Us", text: "Have a question or need to get in touch with our pastoral staff? Reach out to us.", href: "/contact", icon: "MessageSquare", color: "blue" },
          { title: "Volunteer", text: "Discover your spiritual gifts and find a place to serve in one of our active ministries.", href: "/volunteer", icon: "HandHeart", color: "primary" },
          { title: "Submit Announcement", text: "Have an event or news to share with the church family? Submit it for the bulletin.", href: "/submit-announcement", icon: "Megaphone", color: "accent" },
        ],
      }),
      locationMap(),
    ],
    requiredSections: [],
    allowAddSections: true,
    canUnpublish: false,
  },
  {
    key: "about",
    kind: "page",
    route: "/about",
    slug: "about",
    title: "About Stonehill Church",
    description: "About the church.",
    seoTitle: "About Us",
    seoDescription: "Learn about the history, mission, and vision of Stonehill SDA Church.",
    hero: hero("About Stonehill SDA Church", "A community built on faith, love, and service."),
    adoptRecordId: "about",
    sections: [
      sec("content", "pageContent", "about", { backLinkLabel: "Back to Home" }),
      sec("next-steps", "ctaBand", "plain", {
        heading: "Next Steps",
        buttons: [
          btn("Plan Your Visit", "/plan-your-visit"),
          btn("Explore Ministries", "/ministries", "outline"),
          btn("Contact Us", "/contact", "outlineSubtle"),
          btn("Transfer Membership", "/membership-transfer", "ghost"),
        ],
      }),
    ],
    requiredSections: ["content"],
    pinnedFirst: "content",
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "our-beliefs",
    kind: "page",
    route: "/our-beliefs",
    slug: "our-beliefs",
    title: "Our Beliefs",
    description: "What the church believes.",
    seoTitle: "Our Beliefs",
    seoDescription: "Learn about the core beliefs and doctrines of Stonehill SDA Church.",
    hero: hero("Our Beliefs", "What we believe about God, humanity, and salvation."),
    adoptRecordId: "our-beliefs",
    sections: [
      sec("content", "pageContent", "beliefs", {}),
      sec("experience", "ctaBand", "plain", {
        heading: "Experience It With Us",
        buttons: [btn("Plan Your Visit", "/plan-your-visit"), btn("Watch Sermons", "/sermons", "outline"), btn("Contact Us", "/contact", "outlineSubtle")],
      }),
    ],
    requiredSections: ["content"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "our-leaders",
    kind: "page",
    route: "/our-leaders",
    slug: "our-leaders",
    title: "Our Leaders",
    description: "The leaders list, grouped by category.",
    seoTitle: "Our Leaders",
    seoDescription: "Meet the pastoral team and leaders at Stonehill SDA Church.",
    hero: hero("Our Leaders", "Meet the pastoral team and staff serving Stonehill SDA Church."),
    sections: [
      sec("list", "dynamicList", "leaders", {
        groupFallback: "Uncategorized",
        emptyHeading: "Our Team",
        emptyText:
          "Our leadership team information is currently being updated. Please check back later to learn more about the dedicated individuals who serve our church community.",
        emptyButtons: [btn("Contact Us", "/contact", "outline")],
      }),
      sec("get-involved", "ctaBand", "plain", {
        heading: "Get Involved",
        buttons: [btn("Explore Ministries", "/ministries"), btn("Plan Your Visit", "/plan-your-visit", "outline")],
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "ministries",
    kind: "page",
    route: "/ministries",
    slug: "ministries",
    title: "Ministries",
    description: "The ministries list.",
    seoTitle: "Ministries",
    seoDescription: "Discover the ministries at Stonehill SDA Church and find your place to serve and grow.",
    hero: hero("Our Ministries", "Find your place to serve, connect, and grow in faith."),
    sections: [
      sec("list", "dynamicList", "ministries", {
        emptyHeading: "No Ministries Listed",
        emptyText: "Ministry information is currently being updated. Please check back later to discover how you can get involved and serve our community.",
        emptyButtons: [btn("Contact Us for Details", "/contact", "outline")],
      }),
      sec("volunteer", "ctaBand", "bordered", {
        heading: "Ready to volunteer?",
        text: "We believe everyone has unique gifts to share. If you're interested in serving in a specific area, we'd love to help you get connected.",
        buttons: [btn("Volunteer Now", "/volunteer")],
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "ministry-detail",
    kind: "template",
    route: "/ministries/[slug]",
    slug: "template-ministry-detail",
    title: "Ministry page template",
    description: "The frame around every ministry's own page.",
    seoTitle: "",
    seoDescription: "",
    hero: null,
    itemDriven: true,
    sections: [
      sec("frame", "detailFrame", "ministry", {
        backLabel: "Back to Ministries",
        contentHeading: "About this Ministry",
        timeLabel: "Meeting Time",
        leaderLabel: "Ministry Leader",
        emailLabel: "Contact Email",
        categoryLabel: "Category",
        ctaFallbackLabel: "Get Involved",
      }),
    ],
    requiredSections: ["frame"],
    pinnedFirst: "frame",
    allowAddSections: true,
    canUnpublish: false,
  },
  {
    key: "sermons",
    kind: "page",
    route: "/sermons",
    slug: "sermons",
    title: "Sermons",
    description: "The sermon library.",
    seoTitle: "Sermons",
    seoDescription: "Watch or listen to recent sermons and teachings from Stonehill SDA Church.",
    hero: hero("Sermons", "Watch or listen to recent teachings."),
    sections: [
      sec("list", "dynamicList", "sermons", {
        emptyHeading: "No Sermons Available",
        emptyText: "Sermons are currently being updated. Please check back later or visit our YouTube channel for live streams.",
        emptyButtons: [btn("Visit YouTube Channel", "", "outline")],
      }),
      sec("listen-live", "ctaBand", "bordered", {
        heading: "Want to listen live?",
        text: "Join us every Sabbath morning for uplifting worship and biblical teaching. We stream our Divine Worship service online and welcome you to attend in person.",
        buttons: [btn("Watch Live", "/live", "accent"), btn("Plan a Visit", "/plan-your-visit", "outline")],
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "sermon-detail",
    kind: "template",
    route: "/sermons/[slug]",
    slug: "template-sermon-detail",
    title: "Sermon page template",
    description: "The frame around every sermon's own page.",
    seoTitle: "",
    seoDescription: "",
    hero: null,
    itemDriven: true,
    sections: [
      sec("frame", "detailFrame", "sermon", {
        backLabel: "Back to Sermons",
        contentHeading: "About this Message",
        seriesTemplate: "Part of the {series} series",
      }),
      sec("closing", "ctaBand", "bordered", {
        heading: "Did this message bless you?",
        text: "We would love for you to join us in person this Sabbath, or feel free to share this message with a friend.",
        buttons: [btn("Plan a Visit", "/plan-your-visit"), btn("Support Our Ministry", "/give", "outlineSubtle")],
      }),
    ],
    requiredSections: ["frame"],
    pinnedFirst: "frame",
    allowAddSections: true,
    canUnpublish: false,
  },
  {
    key: "live",
    kind: "page",
    route: "/live",
    slug: "live",
    title: "Watch Live",
    description: "The livestream page.",
    seoTitle: "Watch Live",
    seoDescription: "Join our weekly worship services online via our live stream.",
    hero: hero("Watch Live", "Join worship online, then stay connected with recent messages."),
    sections: [
      sec("stream", "liveMain", undefined, {
        streamTitle: "Stonehill SDA Church Worship",
        offlineHeading: "Livestream Opens on YouTube",
        offlineText: "When a specific live video is configured, it will play here. You can always continue to the church channel for live and recent services.",
        offlineButtonLabel: "Open Livestream",
        watchButtonLabel: "Watch on YouTube",
        channelButtonLabel: "Open Church Channel",
        channelFallbackLabel: "Open YouTube",
        timesHeading: "Service Times",
        prayerHeading: "Need Prayer?",
        prayerText: "Our prayer team and pastoral staff would love to stand with you.",
        prayerButton: { label: "Submit a Prayer Request", href: "/prayer-request" },
        note: "The livestream is available for worship services when the church is broadcasting. Past messages remain available through the sermon library and YouTube channel.",
      }),
      sec("recent", "liveRecent", undefined, {
        eyebrow: "Recent Messages",
        heading: "Latest Videos and Sermons",
        browseButton: { label: "Browse Sermons", href: "/sermons" },
        openLabel: "Open on YouTube",
        emptyText: "Recent sermons will appear here once they are published.",
      }),
    ],
    requiredSections: ["stream"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "events",
    kind: "page",
    route: "/events",
    slug: "events",
    title: "Events",
    description: "The upcoming events list.",
    seoTitle: "Events",
    seoDescription: "Join us for upcoming events, gatherings, and special services at Stonehill SDA Church.",
    hero: hero("Upcoming Events", "Connect, grow, and serve with our church family."),
    sections: [
      sec("list", "dynamicList", "events", {
        emptyHeading: "No Upcoming Events",
        emptyText: "We don't have any upcoming events scheduled at the moment. Please check back later or view our church calendar for recurring services.",
        emptyButtons: [btn("View Church Calendar", "/church-calendar", "outline")],
      }),
      sec("stay-updated", "ctaBand", "bordered", {
        heading: "Want to stay updated?",
        text: "Get the latest updates on upcoming events and church announcements by reading our weekly bulletin or following our social media channels.",
        buttons: [btn("View Latest Bulletin", "/church-bulletin"), btn("Contact Us", "/contact", "outline")],
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "event-detail",
    kind: "template",
    route: "/events/[slug]",
    slug: "template-event-detail",
    title: "Event page template",
    description: "The frame around every event's own page.",
    seoTitle: "",
    seoDescription: "",
    hero: null,
    itemDriven: true,
    sections: [
      sec("frame", "detailFrame", "event", {
        backLabel: "Back to Events",
        contentHeading: "Event Details",
        dateLabel: "Date",
        timeLabel: "Time",
        locationLabel: "Location",
        registerLabel: "Register Now",
      }),
    ],
    requiredSections: ["frame"],
    pinnedFirst: "frame",
    allowAddSections: true,
    canUnpublish: false,
  },
  {
    key: "church-calendar",
    kind: "page",
    route: "/church-calendar",
    slug: "church-calendar",
    title: "Church Calendar",
    description: "All upcoming events.",
    seoTitle: "Church Calendar",
    seoDescription: "View the official church calendar for Stonehill SDA Church events and gatherings.",
    hero: hero("Church Calendar", "Stay up to date with everything happening at Stonehill SDA Church."),
    sections: [
      sec("list", "dynamicList", "calendar", {
        emptyHeading: "No Upcoming Events Listed",
        emptyText: "Published church events will appear here as they are added to the calendar.",
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "announcements",
    kind: "page",
    route: "/announcements",
    slug: "announcements",
    title: "Announcements",
    description: "The announcements list.",
    seoTitle: "Announcements",
    seoDescription: "News, updates, and announcements from Stonehill Seventh-day Adventist Church.",
    hero: hero("Announcements", "News and updates from our church family."),
    sections: [
      sec("list", "dynamicList", "announcements", {
        emptyHeading: "No Current Announcements",
        emptyText: "There are no announcements right now. See what's coming up on our events page or read the latest church bulletin.",
        emptyButtons: [btn("Upcoming Events", "/events", "outline"), btn("Church Bulletin", "/church-bulletin", "outline")],
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "announcement-detail",
    kind: "template",
    route: "/announcements/[slug]",
    slug: "template-announcement-detail",
    title: "Announcement page template",
    description: "The frame around every announcement's own page.",
    seoTitle: "",
    seoDescription: "",
    hero: null,
    itemDriven: true,
    sections: [
      sec("frame", "detailFrame", "announcement", {
        backLabel: "All Announcements",
        endedNotice: "This announcement is no longer current and is kept here for reference.",
      }),
    ],
    requiredSections: ["frame"],
    pinnedFirst: "frame",
    allowAddSections: true,
    canUnpublish: false,
  },
  {
    key: "give",
    kind: "page",
    route: "/give",
    slug: "give",
    title: "Give",
    description: "Ways to give.",
    seoTitle: "Give",
    seoDescription: "Support the ministry and mission of Stonehill SDA Church through your tithes and offerings.",
    hero: hero("Give", "Partner with us to make a difference in our community and around the world."),
    sections: [
      sec("ways-to-give", "cardGrid", "give", {
        icon: "Heart",
        heading: "Generosity Changes Lives",
        intro:
          "Your giving supports the ongoing ministries, community outreach, and global missions of Stonehill SDA Church. We believe that we are blessed to be a blessing. Thank you for your generosity.",
        items: [
          { icon: "CreditCard", title: "Give Online", text: "Make a secure one-time or recurring donation using your credit card, debit card, or bank account.", buttonLabel: "AdventistGiving", buttonHref: "" },
          { icon: "Landmark", title: "Give in Person", text: "You can give during our weekly worship services. Offering envelopes are available in the pews.", buttonLabel: "", buttonHref: "" },
          { icon: "Smartphone", title: "Give by App", text: "Download the AdventistGiving app on iOS or Android to give conveniently from your mobile device.", buttonLabel: "", buttonHref: "" },
        ],
      }),
    ],
    requiredSections: [],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "im-new",
    kind: "page",
    route: "/im-new",
    slug: "im-new",
    title: "I'm New",
    description: "What new visitors can expect.",
    seoTitle: "I'm New",
    seoDescription: "Welcome to Stonehill SDA Church! Find out what to expect, where we are located, and how to get connected.",
    hero: hero("Welcome Home", "We're so glad you're here. Discover what Stonehill SDA Church is all about."),
    sections: [
      sec("what-to-expect", "cardGrid", "features", {
        heading: "What to Expect",
        intro:
          "Visiting a new church can be intimidating, but we want you to feel right at home from the moment you arrive. At Stonehill, you'll find a welcoming community, inspiring worship, and biblical teaching that applies to your everyday life.",
        items: [
          { icon: "Coffee", title: "Come as You Are", text: "There is no dress code. Whether you prefer a suit or jeans and a t-shirt, you are welcome here.", buttonLabel: "", buttonHref: "" },
          { icon: "Users", title: "For the Whole Family", text: "We have dedicated, safe, and engaging programs for children and youth during our main services.", buttonLabel: "", buttonHref: "" },
          { icon: "Heart", title: "Authentic Community", text: "Experience worship that lifts the spirit and messages that are rooted in scripture and relevant to life.", buttonLabel: "", buttonHref: "" },
        ],
      }),
      sec("join-us", "joinUs", undefined, {
        heading: "Join Us This Sabbath",
        timesLabel: "Service Times",
        locationLabel: "Location",
        ctaHeading: "Ready to Visit?",
        ctaText: "Let us know you're coming so we can prepare to welcome you, answer any questions, and show you around.",
        buttons: [btn("Plan Your Visit", "/plan-your-visit"), btn("Want to get involved? Volunteer →", "/volunteer", "outline")],
      }),
    ],
    requiredSections: [],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "plan-your-visit",
    kind: "page",
    route: "/plan-your-visit",
    slug: "plan-your-visit",
    title: "Plan Your Visit",
    description: "Visit details and the visit form.",
    seoTitle: "Plan Your Visit",
    seoDescription: "Plan your visit to Stonehill SDA Church. Find service times, directions, and let us know you're coming.",
    hero: hero("Plan Your Visit", "We can't wait to meet you. Here is everything you need to know."),
    form: "visit",
    sections: [
      sec("visit", "visitMain", undefined, {
        heading: "When & Where",
        timesLabel: "Service Times",
        locationLabel: "Location",
        formHeading: "Let Us Know You're Coming!",
        formIntro: "Fill out the form below so we can prepare a welcome gift for you and make sure someone is ready to show you around.",
        submitLabel: "Plan My Visit",
        successMessage: "Thank you! We've received your visit plan and look forward to meeting you soon!",
        privacyNote: "",
      }),
      locationMap(),
    ],
    requiredSections: ["visit"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "contact",
    kind: "page",
    route: "/contact",
    slug: "contact",
    title: "Contact Us",
    description: "Contact details and the contact form.",
    seoTitle: "Contact Us",
    seoDescription: "Get in touch with Stonehill SDA Church. Find our address, phone number, email, and service times.",
    noIndexFollow: true,
    hero: hero("Contact Us", "We'd love to hear from you. Get in touch with our team."),
    form: "contact",
    sections: [
      sec("contact", "contactMain", undefined, {
        heading: "Get in Touch",
        intro: "Whether you have a question about our ministries, need prayer, or just want to say hello, we are here for you.",
        visitLabel: "Visit Us",
        callLabel: "Call Us",
        emailLabel: "Email Us",
        timesLabel: "Service Times",
        linksHeading: "Member Resources",
        links: [
          { label: "Submit a Prayer Request", href: "/prayer-request" },
          { label: "Submit a Maintenance Request", href: "/maintenance-request" },
          { label: "Transfer Your Membership", href: "/membership-transfer" },
        ],
        formHeading: "Send a Message",
        submitLabel: "Send Message",
        successMessage: "Thank you! Your message has been sent successfully. We will get back to you soon.",
        privacyNote: "",
      }),
      locationMap(),
    ],
    requiredSections: ["contact"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "volunteer",
    kind: "page",
    route: "/volunteer",
    slug: "volunteer",
    title: "Volunteer",
    description: "The volunteer form.",
    seoTitle: "Volunteer",
    seoDescription: "Get involved and serve at Stonehill SDA Church. Discover ways to volunteer your time and talents.",
    noIndexFollow: true,
    hero: hero("Volunteer with Us", "God has given each of us unique gifts to serve others. Find your place to serve at Stonehill."),
    form: "volunteer",
    sections: [
      formSection("standard", {
        heading: "Serve the Community",
        text: "Whether you want to greet guests, lead a children's class, or help with tech, there is a place for you to make a difference. Let us know how you'd like to get involved!",
        submitLabel: "Submit Volunteer Form",
        successMessage: "Thank you for your willingness to serve! A ministry leader will contact you soon.",
        privacyNote: "",
      }),
    ],
    requiredSections: ["form"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "prayer-request",
    kind: "page",
    route: "/prayer-request",
    slug: "prayer-request",
    title: "Prayer Request",
    description: "The prayer request form.",
    seoTitle: "Prayer Request",
    seoDescription: "Submit a prayer request to the Stonehill SDA Church prayer team. We would love to pray for you.",
    noIndexFollow: true,
    hero: hero("Prayer Requests", "How can we pray for you today? Our prayer team and pastoral staff are here to support you."),
    form: "prayer",
    sections: [
      formSection("quote", {
        heading: "Submit a Request",
        quote: "\"Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.\"",
        citation: "- Philippians 4:6",
        submitLabel: "Submit Prayer Request",
        successMessage: "Your prayer request has been submitted. We will keep you in our prayers.",
        privacyNote: "",
      }),
    ],
    requiredSections: ["form"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "submit-announcement",
    kind: "page",
    route: "/submit-announcement",
    slug: "submit-announcement",
    title: "Submit Announcement",
    description: "The announcement request form.",
    seoTitle: "Submit Announcement",
    seoDescription: "Submit an announcement request for the church bulletin or website.",
    noIndexFollow: true,
    hero: hero("Submit an Announcement", "Have news or an upcoming event to share with the church family?"),
    form: "announcement",
    sections: [
      formSection("notice", {
        heading: "Announcement Request",
        text: "Please submit announcements by **Wednesday evening** to be included in that weekend's bulletin and slides. All submissions are subject to review and approval by the church staff.",
        submitLabel: "Submit Announcement Request",
        successMessage: "Your announcement request has been submitted for review.",
        privacyNote: "",
      }),
    ],
    requiredSections: ["form"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "maintenance-request",
    kind: "page",
    route: "/maintenance-request",
    slug: "maintenance-request",
    title: "Maintenance Request",
    description: "The maintenance request form.",
    seoTitle: "Maintenance Request",
    seoDescription: "Report an issue or submit a maintenance request for the church building or grounds.",
    noIndexFollow: true,
    hero: hero("Maintenance Request", "Help us keep our church home safe, clean, and functioning."),
    form: "maintenance",
    sections: [
      formSection("standard", {
        heading: "Report an Issue",
        text: "Notice something broken, leaking, or needing attention? Please submit a request to our facilities team so we can address it promptly.",
        submitLabel: "Submit Request",
        successMessage: "Your maintenance request has been submitted to the facilities team.",
        privacyNote: "",
      }),
    ],
    requiredSections: ["form"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "membership-transfer",
    kind: "page",
    route: "/membership-transfer",
    slug: "membership-transfer",
    title: "Membership Transfer",
    description: "The membership transfer form.",
    seoTitle: "Membership Transfer",
    seoDescription: "Request a membership transfer to or from Stonehill SDA Church.",
    noIndexFollow: true,
    hero: hero("Membership Transfer", "Ready to make Stonehill your church home, or moving to a new area?"),
    form: "membership",
    sections: [
      formSection("standard", {
        heading: "Transfer Request",
        text: "Please provide the necessary details so our church clerk can process your transfer efficiently.",
        submitLabel: "Submit Request",
        successMessage: "Your membership transfer request has been submitted. The church clerk will contact you.",
        privacyNote: "",
      }),
    ],
    requiredSections: ["form"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "church-bulletin",
    kind: "page",
    route: "/church-bulletin",
    slug: "church-bulletin",
    title: "Church Bulletin",
    description: "Bulletins from Resources.",
    seoTitle: "Church Bulletin",
    seoDescription: "Download the weekly church bulletin for Stonehill SDA Church.",
    hero: hero("Church Bulletin", "Stay updated with our weekly announcements and order of service."),
    sections: [
      sec("list", "dynamicList", "bulletins", {
        heading: "Recent Bulletins",
        downloadLabel: "Download",
        openLabel: "View",
        addedLabel: "Added:",
        emptyHeading: "No Bulletins Available",
        emptyText: "Please check back later for the latest weekly bulletin and announcements.",
      }),
    ],
    requiredSections: ["list"],
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "resources",
    kind: "page",
    route: "/resources",
    slug: "resources",
    title: "Resources",
    description: "The resource library.",
    seoTitle: "Resources",
    seoDescription: "Access church resources, documents, study guides, and forms.",
    hero: hero("Resources", "Documents, study guides, forms, and more."),
    sections: [
      sec("list", "dynamicList", "resources", {
        backLink: { label: "Back to Home", href: "/" },
        downloadLabel: "Download",
        openLabel: "Open Link",
        emptyHeading: "No Resources Available",
        emptyText: "We are currently organizing our resource library. Please check back later for documents, study guides, and forms.",
      }),
      sec("something-specific", "ctaBand", "bordered", {
        heading: "Looking for something specific?",
        text: "If you need a specific form or document that isn't listed here, please contact the church office for assistance.",
        buttons: [btn("Contact Office", "/contact"), btn("Submit Prayer Request", "/prayer-request", "outline")],
      }),
    ],
    requiredSections: ["list"],
    pinnedFirst: "list",
    allowAddSections: true,
    canUnpublish: true,
  },
  {
    key: "not-found",
    kind: "page",
    route: "/404",
    slug: "page-not-found",
    title: "Page not found (404)",
    description: "Shown when a page does not exist.",
    seoTitle: "",
    seoDescription: "",
    hero: hero("Page not found", "We couldn't find the page you were looking for."),
    sections: [
      sec("links", "notFoundLinks", undefined, {
        text: "It may have moved or no longer exists. These pages might help:",
        buttons: [btn("Home", "/"), btn("Events", "/events", "outline"), btn("Sermons", "/sermons", "outline"), btn("Contact us", "/contact", "outline")],
      }),
    ],
    requiredSections: ["links"],
    allowAddSections: false,
    canUnpublish: false,
  },
  {
    key: "site-chrome",
    kind: "global",
    route: "(every page)",
    slug: "site-header-footer",
    title: "Header and footer",
    description: "Text in the header, footer and live banner on every page.",
    seoTitle: "",
    seoDescription: "",
    hero: null,
    sections: [
      sec("chrome", "siteChrome", undefined, {
        giveLabel: "Give",
        giveHref: "/give",
        copyright: "© {year} Stonehill Seventh-day Adventist Church. All rights reserved.",
        adminLinkLabel: "Admin Login",
        liveBannerTitle: "Live now",
        liveBannerMessage: "Join the Stonehill worship service online.",
        liveBannerCta: "Watch live",
      }),
    ],
    requiredSections: ["chrome"],
    allowAddSections: false,
    canUnpublish: false,
  },
];

const BY_KEY = new Map(SITE_PAGES.map((p) => [p.key, p]));

export function getSitePageDef(key: string): SitePageDef | undefined {
  return BY_KEY.get(key);
}

export function requireSitePageDef(key: string): SitePageDef {
  const def = BY_KEY.get(key);
  if (!def) throw new Error(`Unknown site page: ${key}`);
  return def;
}

/** Slugs the catch-all route must never serve as a custom page. */
export const RESERVED_PAGE_SLUGS = new Set(
  SITE_PAGES.flatMap((p) => [p.slug, ...(p.previousSlugs ?? []), ...(p.route.startsWith("/") && !p.route.includes("[") ? [p.route.slice(1).split("/")[0]] : [])]).filter(Boolean),
);

/** Whether a page can be viewed at its route (templates and the header/footer cannot). */
export function isRoutable(def: SitePageDef): boolean {
  return def.kind === "page" && def.key !== "not-found";
}

/**
 * Where the catch-all route sends a built-in page's own slug or an old slug:
 * the page's route (e.g. /home1 → /), or null when the record has no page of
 * its own (templates, header and footer, the 404 page), which should 404.
 * Undefined when the slug does not belong to a built-in page.
 */
export function systemSlugTarget(slug: string): string | null | undefined {
  const def = SITE_PAGES.find((p) => p.slug === slug || p.previousSlugs?.includes(slug));
  if (!def) return undefined;
  return isRoutable(def) ? def.route : null;
}
