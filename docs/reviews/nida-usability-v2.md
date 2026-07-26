# NiDA usability review protocol

Use a physical NiDA Khmer keyboard layout with the normal browser and device of `nida-reviewer-01`. Synthetic automation does not replace this review.

Record each scenario as `passed` or `failed` in the evidence JSON:

| Scenario ID | Required observation |
|---|---|
| `time-60` | Complete a 60-second test without target exhaustion, lost input, or scrolling failure. |
| `time-120` | Complete a 120-second test; text remains available for the entire timer. |
| `graphemes-50` | Complete a 50-grapheme test and confirm the displayed count and result terminology. |
| `practice-all` | Complete a 25-word all-category practice test and finish it with Ctrl/Cmd+Enter. |
| `practice-category` | Select at least two named categories and confirm their words are natural and relevant. |
| `custom-ime` | Paste a short Khmer target, type it through the normal IME, and confirm raw input appears unchanged in result details. |
| `direct-shortcut` | For `កាំ`, confirm the guide advances from `K` to the single `Shift+A` shortcut. |
| `regular-space` | Confirm a regular space is shown as `Shift+Space`. |
| `zero-width-space` | Confirm a zero-width space is shown as `Space`. |
| `mobile-layout` | On a phone-sized viewport, confirm all mode labels are readable and the page does not horizontally overflow. |

Any impossible input, incorrect NiDA key instruction, data loss, crash, or unreadable primary control is `blocking` or `high`. Release requires every scenario to pass and zero unresolved blocking/high findings.
