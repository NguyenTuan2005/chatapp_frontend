import type { ChatMessage } from "../types/Chat";

export interface Bank {
    bin: string;
    name: string;
    aliases: string[];
}

const BANKS: Bank[] = [
    { bin: "970407", name: "Techcombank", aliases: ["techcombank", "tcb"] },
    { bin: "970436", name: "Vietcombank", aliases: ["vietcombank", "vcb"] },
    { bin: "970422", name: "MB Bank", aliases: ["mbbank", "mb bank", "mb"] },
    { bin: "970416", name: "ACB", aliases: ["acb"] },
    { bin: "970418", name: "BIDV", aliases: ["bidv"] },
    { bin: "970415", name: "VietinBank", aliases: ["vietinbank", "ctg"] },
    { bin: "970423", name: "TPBank", aliases: ["tpbank", "tp bank"] },
    { bin: "970432", name: "VPBank", aliases: ["vpbank", "vp bank"] },
    { bin: "970403", name: "Sacombank", aliases: ["sacombank", "stb"] },
    { bin: "970405", name: "Agribank", aliases: ["agribank"] },
];

export interface BankInfo {
    bank: Bank;
    accountNumber: string;
    message: ChatMessage | null;
}


export function parseBankMessage(text: string): BankInfo | null {
    const normalized = text.normalize("NFC").trim().toLowerCase();
    const numbers = normalized.match(/\d+/g);
    if (numbers?.length !== 1) return null;

    const accountNumber = numbers[0];
    if (accountNumber.length < 6 || accountNumber.length > 19) return null;


    const rest = normalized
        .replace(accountNumber, " ")
        .replace(/số tài khoản|stk|ngân hàng|[:\-–,.|]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    const bank = BANKS.find((b) => b.aliases.includes(rest));

    return bank ? { bank, accountNumber, message: null } : null;
}