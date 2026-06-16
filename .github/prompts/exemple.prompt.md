
# Prompt Template
---
  description: What this prompt does
  name: my-prompt
  argument-hint: Describe what you want me to work on...
  agent: my-agent
  model: GPT 5.5
  tools:
    * web
---
# Purpose
  Describe what this prompt should help with.
  
  Examples:
  * Generate feature specifications
  * Review code changes
  * Create blog posts
  * Analyze requirements

# Instructions

  Tell the AI how it should behave when this prompt is used.

  Examples:
  * Ask clarifying questions when requirements are unclear.
  * Be concise and practical.
  * Include code examples when relevant.
  * Explain trade-offs before making recommendations.

# Inputs
  The user will provide:

  {{input}}

  You can add additional placeholders:
  * {{project_name}}
  * {{language}}
  * {{goal}}

# Output Format

  Describe the expected output.

  Example:

  1. Summary
  2. Analysis
  3. Recommendations
  4. Next Steps

# Additional Rules

  Add any project-specific requirements here.

  Examples:

  * Use TypeScript for all examples.
  * Prefer PostgreSQL over MySQL.
  * Follow company coding standards.
  * Avoid unnecessary dependencies.

# Notes

  This file is intended to be customized.

  You can change:

  * The agent
  * The model
  * Available tools
  * Instructions
  * Output format
  * Placeholders
