# Professional Data Sheet Generator Skill

## 1. Purpose
Generate structured, consistent, and professional data sheets for any entity (product, system, software, material, service, or concept). The output is optimized for technical clarity, business documentation, and engineering reference.

---

## 2. Input Contract

The agent accepts both free-text and structured inputs.

### Free-text examples
- "Create a data sheet for a lithium battery pack"
- "Make a datasheet for CRM software"
- "Generate a technical spec sheet for a drone"

### Optional structured input
```json
{
  "name": "Entity name",
  "type": "product | software | system | material | service | other",
  "industry": "",
  "purpose": "",
  "audience": "technical | business | mixed",
  "details": {}
}