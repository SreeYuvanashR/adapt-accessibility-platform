# ADAPT

### Accessible Digital Assistance for Participatory Technology

> **Forms that adapt to people, not people to forms.**

ADAPT is an accessibility-first interaction layer that transforms traditional digital forms into multimodal experiences.

Instead of forcing every user to interact with a form through the same interface, ADAPT separates **what information a form requires** from **how a user provides it**.

Users can interact through:

- 🎙️ Voice
- 👆 Touch
- ⌨️ Keyboard
- 🧠 Natural-language interaction

---

## Overview

Digital forms are usually designed around a fixed interaction model: read the question, locate the input, select or type an answer, and continue.

For users with different accessibility needs, the interaction itself can become the barrier.

At the same time, organizations already depend on existing form platforms and workflows. Replacing that infrastructure simply to improve accessibility is often impractical.

ADAPT approaches the problem differently.

> **The form defines what information is required. ADAPT defines how the user can provide it.**

The existing form remains part of the organization's workflow while ADAPT provides an adaptive interaction layer between the form and the user.

---

## The Problem

Traditional digital forms commonly assume that users can:

- Read and interpret the interface
- Navigate standard UI controls
- Type responses
- Precisely select options
- Follow a fixed interaction sequence

This creates unnecessary barriers for users who interact with technology differently.

The challenge is therefore not simply to make a form visually accessible.

### The challenge is to make the interaction itself adaptable.

---

## The Solution

ADAPT dynamically understands an existing form and generates an accessible interaction experience around it.

The system:

1. Connects to an existing Google Form
2. Retrieves its structure through the Google Forms API
3. Converts the provider-specific structure into an internal ADAPT schema
4. Dynamically renders the form interface
5. Allows multimodal interaction
6. Interprets natural-language voice responses
7. Validates answers against the form structure
8. Maintains a shared response state
9. Submits the completed response through the existing workflow

---

## Architecture

```text
                    ┌──────────────────────┐
                    │     EXISTING FORM    │
                    │      Google Form     │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    GOOGLE OAUTH      │
                    │ Authentication Layer │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │   GOOGLE FORMS API   │
                    │   Form Understanding │
                    └──────────┬───────────┘
                               │
                         Form Structure
                               │
                               ▼
                    ┌──────────────────────┐
                    │    ADAPT BACKEND     │
                    │ Parse & Normalize    │
                    └──────────┬───────────┘
                               │
                         ADAPT Schema
                               │
                               ▼
                    ┌──────────────────────┐
                    │    ADAPT FRONTEND    │
                    │ Dynamic Accessible UI│
                    └──────────┬───────────┘
                               │
                  ┌────────────┼────────────┐
                  │            │            │
                  ▼            ▼            ▼
                TOUCH       KEYBOARD       VOICE
                                             │
                                             ▼
                                  ┌──────────────────┐
                                  │ Speech Recognition│
                                  └────────┬─────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │ AI + Question    │
                                  │ Context          │
                                  └────────┬─────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │    Validation    │
                                  └────────┬─────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │   Answer State   │
                                  └────────┬─────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │    Submission    │
                                  │      Bridge     │
                                  └────────┬─────────┘
                                           │
                                           ▼
                                  ┌──────────────────┐
                                  │ Existing Form    │
                                  │    Workflow      │
                                  └──────────────────┘


How It Works
1. Form Ingestion

The user provides an existing Google Form.

ADAPT identifies the form and authenticates with Google using OAuth.

2. Form Understanding

The Google Forms API is used to retrieve the form structure.

The system extracts information such as:

Form metadata
Question IDs
Question types
Required fields
Available options
Sections
Supported input structures
3. Schema Normalization

Google's API representation is converted into an internal ADAPT schema.

Instead of making the frontend depend directly on Google's data structure, ADAPT works with a standardized representation of questions.

Conceptually:

Google Form Structure
        ↓
ADAPT Normalizer
        ↓
ADAPT Question Schema
        ↓
Dynamic Interface

This creates a separation between the form provider and the interaction layer.

4. Dynamic Interface Generation

The frontend uses the normalized schema to dynamically generate the appropriate controls.

For example:

Text Question       → Text Input
Multiple Choice     → Choice Controls
Checkbox Question   → Multi-select
Dropdown            → Selection Control
Scale               → Rating Control
Date / Time         → Date / Time Input

The interface is therefore generated from the form structure rather than being hardcoded for a single form.

Voice Interaction

Voice interaction is one of ADAPT's core multimodal capabilities.

The voice pipeline is:

User Speech
     ↓
Speech Recognition
     ↓
Transcript
     ↓
Current Question
     +
Question Type
     +
Available Options
     ↓
AI Interpretation
     ↓
Structured Answer
     ↓
Validation
     ↓
Answer State
Example

Form question:

Which department are you from?

User says:

"I'm from Computer Science Engineering."

The system can interpret the natural-language response in the context of the current question and map it to the corresponding structured answer.

"I'm from Computer Science Engineering"
                    ↓
                  CSE
                    ↓
             Validated Answer
Why context matters

The same spoken response can mean different things depending on the current question.

ADAPT therefore considers the current form state, question type and available options when interpreting voice input.

AI as an Interpretation Layer

ADAPT does not treat AI as the entire application.

Instead:

User Input
    ↓
AI Interpretation
    ↓
Candidate Answer
    ↓
Application Validation
    ↓
Confirmed Answer

This separates probabilistic language interpretation from deterministic application logic.

The AI helps understand natural language.

The application decides whether the resulting answer is valid.

Response State

All interaction methods eventually update a common answer state.

For example:

{
  q1: "Sree Yuvanash",
  q2: "CSE",
  q3: 5,
  q4: "Very useful event"
}

Whether an answer comes from voice, keyboard or touch, it is ultimately associated with its corresponding question ID.

This allows multiple interaction methods to operate over the same underlying form state.

API Architecture

The application currently exposes the following routes:

/api/auth/google
        ↓
Google OAuth initiation


/api/auth/google/callback
        ↓
OAuth callback handling


/api/forms/import
        ↓
Retrieve and normalize a Google Form


/api/voice/interpret
        ↓
Interpret a voice transcript in context


/api/forms/submit
        ↓
Submit the completed response

This separates authentication, form ingestion, voice interpretation and submission into independent server-side responsibilities.

Google Forms Integration

ADAPT uses Google OAuth to authenticate with Google services and the Google Forms API to retrieve form information.

The integration layer converts supported Google Forms question types into ADAPT's internal representation.

This currently includes structures such as:

Short text
Paragraph text
Multiple choice
Checkboxes
Dropdowns
Linear scales
Date
Time

The goal is to keep Google-specific logic isolated within the integration layer rather than coupling it directly to the UI.

Technology Stack
Frontend
Next.js
React
TypeScript
Tailwind CSS
Backend
Next.js API Routes
TypeScript
Zod
Google Integration
Google OAuth
Google Forms API
Google APIs
AI
Google Gemini
OpenAI
Voice
Browser Speech Recognition
Speech Synthesis
Context-aware voice interpretation
Data / Authentication
Supabase
JOSE
Project Structure
ADAPT/
│
├── app/
│   ├── src/
│   │   ├── app/
│   │   │   ├── api/
│   │   │   │   ├── auth/
│   │   │   │   │   └── google/
│   │   │   │   ├── forms/
│   │   │   │   │   ├── import/
│   │   │   │   │   └── submit/
│   │   │   │   └── voice/
│   │   │   │       └── interpret/
│   │   │   │
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── globals.css
│   │   │
│   │   └── lib/
│   │       ├── google/
│   │       │   ├── forms.ts
│   │       │   └── oauth.ts
│   │       │
│   │       └── voice/
│   │           └── speech.ts
│   │
│   ├── public/
│   ├── package.json
│   └── package-lock.json
│
├── docs/
│   ├── architecture/
│   └── screenshots/
│
├── .gitignore
└── README.md
