# Narraitor MVP Roadmap

What has shipped is in [RELEASES.md](../../RELEASES.md). Open work is in the [GitHub milestones](https://github.com/jerseycheese/Narraitor/milestones). This page holds the plan and the launch criteria, not status. v1 takes bug fixes only, so the phases below are the original MVP plan, not a work queue.

Narraitor is single-player and browser-local, with the player supplying their own provider key. No
accounts, no server-side sync. Whether that ever changes is an open decision (#1744), and
monetization is a separate track behind it (#495).

## What the MVP Does
It's a complete solo narrative RPG experience where you can:
- Create any fictional world you want with AI assistance for attributes and skills
- Build characters that actually fit your world's rules and theme
- Play through AI-generated stories that adapt to your choices and setting
- Track your progress and decisions in a persistent journal
- Pick up exactly where you left off with automatic session saving

## Development Phases

### Phase 1: Core Systems
- World Creation System with AI assistance
- Character System with creation wizard and editing
- Narrative Engine with Gemini integration
- Narrative ending detection and handling
- Decision point presentation system
- Journal System with categorization
- State management and persistence
- Navigation System improvements
- Toast notification system
- Keyboard navigation support
- AI consistency validation tools
- Character Creation Auto-Save and Recovery

### Phase 2: UI/UX Polish
Making the experience smooth.

**Priority 1: Narrative Consistency & Lore**
Reliable AI memory matters most for the experience, so the work is tightening consistency:
- Narrative consistency checks (#188-191)
- Decision consequence tracking (#210, #198, #196)
- Long-term story impact systems

**Priority 2: Player-Facing Polish**
- Journal system completeness (entry viewing #174-179, formatting #257-263, choice tracking, session boundaries)
- Narrative display quality (#257-268, #274-284) - story text must be readable and professional
- Character system polish (in-game reference access, post-creation modifications)
- Inventory UI (a minimum viable UI over the existing backend)

**Priority 3: World Configuration**
- Custom attribute definition
- Attribute suggestion workflow improvements

### Phase 2.5: Developer Infrastructure
Building debugging and tooling for production support.

**Priority 1: Error Handling (MVP Blocker)**
Cannot ship without graceful error handling:
- Runtime error capture and display (#159, #158, #155)
- AI service error viewing (#201-203)
- Error boundaries and recovery

**Priority 2: Development Tools**
Useful for ongoing development but not blocking MVP:
- AI service request/response debugging tools
- Application state debugging interfaces
- Developer console access and programmatic debugging
- Performance monitoring and measurement tools

### Phase 3: Testing & Quality
Making sure everything works reliably across different environments and use cases.

- Visual regression testing for UI consistency
- E2E coverage for critical user flows
- Performance optimization (especially AI response times which can be slow)
- Accessibility audit and compliance fixes
- Cross-browser testing and compatibility

### Phase 4: Launch Preparation
This is about getting ready for broader use beyond just personal development.

- Production deployment setup and monitoring
- User onboarding flow for people who aren't me
- Documentation and help system that actually makes sense
- Analytics to understand how people use it
- Marketing website/landing page

## Technical Debt & Infrastructure
- Optimize bundle size and performance
- Enhance error boundaries and recovery
- Improve TypeScript strictness
- Add logging/monitoring

## Post-MVP Features (Explicitly Deferred)
Features that are valuable but not required for initial launch:

**Multi-provider extras (Epic #879)**
Native Claude SDK (#894), multi-provider image generation (#897, #898), advanced provider settings
(#899), a community preset library (#900), per-task provider routing (#901) and MCP integration
(#904).

**Advanced Features**
- Economy and trading systems
- Advanced character progression systems
- Content moderation and filters
- Voice narration support
- Mobile app versions

Multiplayer and shared worlds were closed as not planned during the v1.2 scoping pass (#1370 and
children), along with the adaptive-pacing personalization cluster. Both assumed accounts and a
server that has never been decided on, and that decision now lives in #1744.

**Infrastructure**
- Advanced CI/CD pipeline enhancements
- Dependency updates (Next.js 16, Storybook 9.x, test stack)

## Success Metrics
- All critical path issues resolved
- <3s page load time on average connection
- 100% keyboard navigable
- WCAG 2.1 AA compliance
- <5% error rate in production
- Positive user feedback from beta testing

## Launch Criteria
- All Phase 1-3 items complete
- Security audit passed
- Performance benchmarks met
- Beta testing feedback incorporated
- Documentation complete
- Marketing materials ready
