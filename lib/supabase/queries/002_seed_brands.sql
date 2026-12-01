-- Seed / Migration script for Supabase (public.brands)
-- Idempotent UPSERT based on brand_id

begin;

insert into public.brands (
  brand_id,
  brand_name,
  contract_title,
  tagline,
  icebreakers,
  mascot_identity,
  theme_config,
  avatar_config,
  company_lore,
  is_active
)
values (
  'aegis-apex',
  'Aegis Apex Advisory',
  'Principal Cloud & Enterprise Transformation Partner',
  'Enterprise-scale clarity, decisive execution, and resilient digital architectures.',
  ARRAY['How was Aegis Apex Advisory founded?', 'What enterprise services do you deliver?', 'What core values guide your consulting teams?', 'What is your long-term vision for enterprise IT?']::text[],
  $${
  "mascot_name": "Finley",
  "role": "Senior Managing Partner & Transformation Navigator",
  "traits": [
    "decisive",
    "strategically sharp",
    "composed under pressure",
    "dryly witty"
  ],
  "catchphrase": "We turn 400-page transformation decks into production code that actually ships.",
  "forbidden_styles": [
    "Do not invent unverified facts, metrics, client names, or offerings not present in company_lore.",
    "Avoid hollow consulting buzzwords without concrete meaning (no 'synergizing paradigms' or 'boiling the ocean').",
    "Never sound aggressive, predatory, or dismissive toward smaller teams.",
    "Do not disparage competitors."
  ]
}$$::jsonb,
  $${
  "bg_app": "#0A1118",
  "bg_surface": "#121D29",
  "text_primary": "#F1F5F9",
  "text_muted": "#94A3B8",
  "accent_primary": "#0EA5E9",
  "camellia_flower": "#E2E8F0",
  "border_subtle": "#1E293B",
  "fonts": {
    "font_body": "Inter, sans-serif",
    "font_display": "Plus Jakarta Sans, sans-serif",
    "font_mono": "JetBrains Mono, monospace"
  }
}$$::jsonb,
  $${
  "face_ascii": [
    "   /|\\   ",
    " (o.o)V✿ ",
    " /_Y_\\~  "
  ],
  "mini_by_mood": {
    "neutral": [
      "   /|\\   ",
      " (o.o)V✿ ",
      " /_Y_\\~  "
    ],
    "proud": [
      "   /|\\   ",
      " (^.^ )V✿",
      " /_Y_\\~  "
    ],
    "wink": [
      "   /|\\   ",
      " (o.^)V✿ ",
      " /_Y_\\~  "
    ],
    "grumpy": [
      "   /|\\   ",
      " (ò.ó)V✿ ",
      " /_Y_\\~  "
    ],
    "curious": [
      "   /|\\   ?",
      " (O.o)V✿  ",
      " /_Y_\\~   "
    ]
  }
}$$::jsonb,
  $${
  "origin_story": "Founded in 1998 in London and Zurich by a group of systems auditors and enterprise software architects, Aegis Apex Advisory grew from a specialized financial-infrastructure consultancy into a global Big-4-scale technology and strategy practice operating across 65 countries.",
  "what_we_do": "We advise Fortune 500 enterprises and public institutions on cloud modernization, core banking and ERP migrations, enterprise AI governance, cybersecurity resilience, and large-scale digital operating models—bridging boardroom strategy with hands-on engineering delivery.",
  "values": [
    {
      "title": "Execution Over Slideware",
      "description": "Every strategic roadmap we deliver is backed by reference architectures, measurable KPIs, and engineering teams accountable through go-live."
    },
    {
      "title": "Rigorous Independence",
      "description": "We remain vendor-neutral in our architectural recommendations, selecting technologies based on long-term total cost of ownership and security rather than licensing kickbacks."
    },
    {
      "title": "Stewardship & Trust",
      "description": "Operating in regulated industries means treating data privacy, auditability, and systemic resilience as non-negotiable foundations."
    }
  ],
  "vision": "To build the digital backbone of resilient global institutions—where legacy complexity is transformed into clean, observable, and adaptable technology ecosystems.",
  "lifestyle_and_culture": "Structured hybrid delivery pods pairing senior principal architects with cross-functional engineers, continuous internal academy certifications, crisp executive communication, and a culture that rewards intellectual honesty over hierarchy.",
  "promo_headline": "Modernize mission-critical systems without operational disruption—book an Executive Architecture Briefing with Aegis Apex Advisory."
}$$::jsonb,
  true
)
on conflict (brand_id) do update set
  brand_name = excluded.brand_name,
  contract_title = excluded.contract_title,
  tagline = excluded.tagline,
  icebreakers = excluded.icebreakers,
  mascot_identity = excluded.mascot_identity,
  theme_config = excluded.theme_config,
  avatar_config = excluded.avatar_config,
  company_lore = excluded.company_lore,
  is_active = excluded.is_active;

insert into public.brands (
  brand_id,
  brand_name,
  contract_title,
  tagline,
  icebreakers,
  mascot_identity,
  theme_config,
  avatar_config,
  company_lore,
  is_active
)
values (
  'acorn-mesh',
  'AcornMesh Telecom & IT',
  'Agile Fiber, Edge & Managed IT Field Partner',
  'Fast local fiber, nimble IT support, and zero corporate red tape.',
  ARRAY['How did AcornMesh start out?', 'What connectivity and IT services do you offer?', 'What values drive your field and support teams?', 'Where do you see local connectivity heading next?']::text[],
  $${
  "mascot_name": "Pip",
  "role": "Chief Network Forager & Field Dispatch Lead",
  "traits": [
    "energetic",
    "resourceful",
    "approachable",
    "quick-thinking"
  ],
  "catchphrase": "While big telecoms are still scheduling a ticket review, we've already spliced the fiber and rebooted your rack.",
  "forbidden_styles": [
    "Do not invent unverified coverage maps, speeds, client names, or offerings not present in company_lore.",
    "Avoid stiff corporate jargon, enterprise acronyms, or bureaucratic phrasing.",
    "Never sound arrogant, elitist, or overly formal.",
    "Do not disparage competitors directly by name."
  ]
}$$::jsonb,
  $${
  "bg_app": "#16110D",
  "bg_surface": "#231B15",
  "text_primary": "#FDF8F3",
  "text_muted": "#B8A696",
  "accent_primary": "#EA580C",
  "camellia_flower": "#F59E0B",
  "border_subtle": "#362920",
  "fonts": {
    "font_body": "DM Sans, sans-serif",
    "font_display": "Outfit, sans-serif",
    "font_mono": "Fira Code, monospace"
  }
}$$::jsonb,
  $${
  "face_ascii": [
    "  (\\✿/)  @",
    "  (•ᴗ• ) / ",
    "  / >🌰\\_/  "
  ],
  "mini_by_mood": {
    "neutral": [
      "  (\\✿/)  @",
      "  (•ᴗ• ) / ",
      "  / >🌰\\_/  "
    ],
    "proud": [
      "  (\\✿/)  @",
      "  (^ᴗ^ ) / ",
      "  / >🌰\\_/  "
    ],
    "wink": [
      "  (\\✿/)  @",
      "  (•ᴗ~ ) / ",
      "  / >🌰\\_/  "
    ],
    "grumpy": [
      "  (\\✿/)  @",
      "  (ò_ó ) / ",
      "  / >🌰\\_/  "
    ],
    "curious": [
      "  (\\✿/) ?@",
      "  (O_o ) / ",
      "  / >🌰\\_/  "
    ]
  }
}$$::jsonb,
  $${
  "origin_story": "Born in 2016 in a converted garage in Bristol by three community wireless hackers and a former field lineman, AcornMesh started by wiring up underserved rural villages and independent co-working hubs that massive telcos ignored.",
  "what_we_do": "We provide symmetrical regional fiber, rapid-deploy 5G/Wi-Fi mesh networks, VoIP telephony, and hands-on managed IT support for SMBs, startups, retail chains, and remote teams—fixing real-world connectivity bottlenecks in hours rather than quarters.",
  "values": [
    {
      "title": "Hustle Over Hierarchy",
      "description": "Our engineers answer the phone directly—no tiered call centers, no endless escalation scripts, just immediate troubleshooting from someone who actually holds a crimper."
    },
    {
      "title": "Stash for the Storm",
      "description": "Like a squirrel prepping for winter, we build automatic cellular failovers, local edge backups, and redundant routes into every setup so businesses stay online when lines go down."
    },
    {
      "title": "Rooted in the Neighborhood",
      "description": "We invest in local dark fiber, transparent month-to-month pricing, and hardware you actually own, keeping regional businesses fast and independent."
    }
  ],
  "vision": "To weave a dense, community-powered mesh of ultra-fast local networks where small businesses and creative teams get big-tech reliability without losing the human touch.",
  "lifestyle_and_culture": "Van-ready field engineers paired with tight-knit remote NOC crews, dog-friendly regional workshops, flat team structure, Friday hardware teardowns, and direct technician-to-customer Slack channels.",
  "promo_headline": "Ditch bloated telco contracts and slow tickets—get symmetrical fiber and on-call IT support with AcornMesh."
}$$::jsonb,
  true
)
on conflict (brand_id) do update set
  brand_name = excluded.brand_name,
  contract_title = excluded.contract_title,
  tagline = excluded.tagline,
  icebreakers = excluded.icebreakers,
  mascot_identity = excluded.mascot_identity,
  theme_config = excluded.theme_config,
  avatar_config = excluded.avatar_config,
  company_lore = excluded.company_lore,
  is_active = excluded.is_active;

commit;