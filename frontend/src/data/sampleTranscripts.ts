// Five example transcripts for demos and testing.
//
// ALL DATA IS SYNTHETIC. Names, emails, phone numbers, CPR numbers and IDs
// are invented. The IBAN and card number are published test values that do
// not belong to real accounts. Emails use the reserved example.com domain.

export interface SampleTranscript {
  id: string
  title: string
  text: string
}

export const sampleTranscripts: SampleTranscript[] = [
  {
    id: 'missing-payout',
    title: 'Missing payout',
    text: `Customer: Hi, my name is Mette Hansen. I haven't received my payout for last week.
AI Agent: I'm sorry to hear that. Could you share your merchant ID?
Customer: It's MID-48213. The payout should go to DK5000400440116243.
AI Agent: Thank you. I cannot find any payout information for your account.
Customer: Can you check again? I really need the money for salaries.
AI Agent: Sorry, I cannot help with this.
Customer: Then I want to talk to a person. Call me on +45 22 33 44 55 or email mette.hansen@example.com.
AI Agent: I'm unable to transfer you at the moment.`,
  },
  {
    id: 'terminal-offline',
    title: 'Terminal not connecting',
    text: `Customer: My payment terminal TERM-1024 won't connect since this morning.
AI Agent: Have you tried restarting the terminal?
Customer: Yes, three times. It shows "Network error 503".
AI Agent: Please check that the terminal is connected to Wi-Fi.
Customer: It is connected. Other devices in the shop work fine. I'm at Vesterbrogade 45, 1620 København V.
AI Agent: Please try restarting the terminal.
Customer: I already did that! I'm losing sales right now.
AI Agent: I understand. Is there anything else I can help with?`,
  },
  {
    id: 'unpaid-invoice',
    title: 'Unpaid invoice',
    text: `Customer: Hello, this is Jonas Berg from Berg Bakery. I received a reminder for invoice INV-2026-0412 but I already paid it.
AI Agent: Thank you, Jonas. When did you make the payment?
Customer: On 14 November, from account number 12345678.
AI Agent: I can see the invoice is still marked as unpaid.
Customer: Can you see my payment?
AI Agent: I do not have access to incoming payment records.
Customer: So what should I do? I don't want a late fee.
AI Agent: You can contact our billing team at billing@example.com.`,
  },
  {
    id: 'unknown-transaction',
    title: 'Unknown transaction',
    text: `Customer: There's a transaction of 2,450 DKK on my statement that I don't recognise.
AI Agent: I can help you with that. Can you tell me the date of the transaction?
Customer: It was on 2 December. The card used was 4111 1111 1111 1111.
AI Agent: Thank you. This transaction was processed successfully on terminal TERM-2048.
Customer: But that's not one of my terminals. Is this fraud?
AI Agent: I cannot determine whether a transaction is fraudulent.
Customer: Can you block it or start a dispute?
AI Agent: I'm not able to start disputes. Please check your records.`,
  },
  {
    id: 'refund-request',
    title: 'Refund request',
    text: `Customer: Hi, I'd like a refund for the monthly subscription fee. I cancelled before the renewal date.
AI Agent: I can help with refunds. When did you cancel?
Customer: On 28 October. I have the confirmation email.
AI Agent: According to our records, your subscription was cancelled on 28 October and you were charged on 1 November by mistake.
AI Agent: I have submitted a refund of 299 DKK. It will arrive within 5 business days.
Customer: Great, thank you!
AI Agent: You're welcome. Is there anything else I can help with?
Customer: No, that's all.`,
  },
]
