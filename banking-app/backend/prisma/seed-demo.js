import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/db.js';
import { generateRef } from '../src/utils/generateRef.js';

const demoPassword = process.env.DEMO_ACCOUNT_PASSWORD || 'SaccoDemo2026!';
if (Buffer.byteLength(demoPassword, 'utf8') < 12 || Buffer.byteLength(demoPassword, 'utf8') > 72) {
  throw new Error('DEMO_ACCOUNT_PASSWORD must be 12–72 UTF-8 bytes.');
}

const administrators = [
  { fullName: 'Demo Administrator', role: 'admin', email: 'demo.admin@example.test' },
];

const staff = [
  { fullName: 'Demo Cashier', role: 'cashier', slug: 'cashier' },
  { fullName: 'Demo Credit Officer', role: 'credit_officer', slug: 'credit-officer' },
  { fullName: 'Demo Accountant', role: 'accountant', slug: 'accountant' },
  { fullName: 'Demo Board Member', role: 'board', slug: 'board' },
  { fullName: 'Demo Internal Auditor', role: 'auditor', slug: 'auditor' },
  { fullName: 'Demo IT Support', role: 'it_support', slug: 'it-support' },
].map((person) => ({ ...person, email: `demo.${person.slug}@example.test` }));

const memberNames = ['Lenny', 'Jane', 'Justin', 'Alice', 'Manu', 'Telvin', 'Malivin'];
const members = memberNames.map((firstName, index) => {
  const code = String(index + 1).padStart(4, '0');
  return {
    fullName: `${firstName} Demo`,
    email: `${firstName.toLowerCase()}.demo@example.test`,
    phone: `DEMO-${code}`,
    nationalId: `DEMO-ID-${code}`,
    address: 'Demo data only',
  };
});
const lennyJustinProfile = {
  fullName: 'Lenny Justin',
  email: 'lenny.justin@example.test',
  phone: 'DEMO-LJ-0001',
  nationalId: 'DEMO-ID-LJ-0001',
  address: 'Demo data only',
};

const nonMemberAccounts = [...administrators, ...staff];
const allEmails = [...nonMemberAccounts, ...members].map(({ email }) => email);

async function ensureLoanForMember(tx, member, principal, status = 'pending') {
  const existingLoan = await tx.loan.findFirst({
    where: { memberId: member.id, principal: { gte: BigInt(principal) }, status },
    select: { id: true, principal: true, status: true },
  });

  if (existingLoan) return existingLoan;

  return tx.loan.create({
    data: {
      loanNo: generateRef('LOAN'),
      memberId: member.id,
      principal: BigInt(principal),
      interestRate: Number(process.env.DEFAULT_LOAN_INTEREST_RATE || 12),
      termMonths: 12,
      totalInterest: BigInt(Math.round(principal * (Number(process.env.DEFAULT_LOAN_INTEREST_RATE || 12) / 100))),
      totalRepayable: BigInt(principal + Math.round(principal * (Number(process.env.DEFAULT_LOAN_INTEREST_RATE || 12) / 100))),
      outstandingBalance: BigInt(principal),
      status,
      applicationNote: 'Demo data for guarantor workflow.',
    },
    select: { id: true, principal: true, status: true },
  });
}

async function ensureDemoSavingsData(member, index, cashierId) {
  const savingsAccount = await prisma.savingsAccount.findFirst({
    where: { memberId: member.id, status: 'active' },
    select: { id: true, balance: true },
  });
  if (!savingsAccount) return;

  const amount = BigInt([15000, 22000, 7800, 34500, 12600, 9500, 18750, 300000][index]);
  const reference = `DEMO-SAVINGS-${String(index + 1).padStart(4, '0')}`;
  if (!(await prisma.transaction.findUnique({ where: { reference }, select: { id: true } }))) {
    await prisma.$transaction(async (tx) => {
      const account = await tx.savingsAccount.findUnique({ where: { id: savingsAccount.id } });
      const balanceAfter = account.balance + amount;
      await tx.savingsAccount.update({
        where: { id: account.id },
        data: { balance: balanceAfter },
      });
      await tx.transaction.create({
        data: {
          reference,
          memberId: member.id,
          savingsAccountId: account.id,
          type: 'deposit',
          amount,
          balanceAfter,
          channel: 'cash',
          description: 'Demo-only sample savings deposit. No real money was received.',
          createdBy: cashierId,
          createdAt: new Date(Date.now() - (7 - index) * 24 * 60 * 60 * 1000),
        },
      });
    });
  }

  if (!(await prisma.share.findFirst({ where: { memberId: member.id }, select: { id: true } }))) {
    await prisma.share.create({
      data: { memberId: member.id, units: 5 + index * 2, valuePerShare: 1000n },
    });
  }
}

async function ensureLennyJustinMemberAccount(passwordHash) {
  const [existingUser, existingMember] = await Promise.all([
    prisma.user.findUnique({ where: { email: lennyJustinProfile.email } }),
    prisma.member.findFirst({
      where: {
        OR: [
          { email: lennyJustinProfile.email },
          { phone: lennyJustinProfile.phone },
          { nationalId: lennyJustinProfile.nationalId },
        ],
      },
    }),
  ]);
  const linkedMemberUser = existingMember
    ? await prisma.user.findUnique({ where: { memberId: existingMember.id } })
    : null;

  if (existingUser && (!existingMember
    || existingUser.fullName !== lennyJustinProfile.fullName
    || existingUser.role !== 'member'
    || existingUser.memberId !== existingMember.id
    || existingMember.fullName !== lennyJustinProfile.fullName
    || existingMember.email !== lennyJustinProfile.email
    || existingMember.phone !== lennyJustinProfile.phone
    || existingMember.nationalId !== lennyJustinProfile.nationalId)) {
    throw new Error('The Lenny Justin demo email or member identifiers belong to a conflicting account; no demo member changes were made.');
  }
  if (linkedMemberUser && linkedMemberUser.email !== lennyJustinProfile.email) {
    throw new Error('The Lenny Justin demo member is already linked to a different portal email; no demo member changes were made.');
  }

  if (existingMember && existingMember.status !== 'active') {
    throw new Error('The Lenny Justin demo member is not active; no demo member changes were made.');
  }

  if (existingMember) {
    return prisma.$transaction(async (tx) => {
      if (!existingUser) {
        await tx.user.create({
          data: {
            fullName: lennyJustinProfile.fullName,
            email: lennyJustinProfile.email,
            role: 'member',
            isActive: true,
            passwordChangeRequired: false,
            passwordHash,
            memberId: existingMember.id,
          },
        });
      } else {
        await tx.user.update({
          where: { id: existingUser.id },
          data: { passwordHash, passwordChangeRequired: false, isActive: true },
        });
      }
      if (!(await tx.savingsAccount.findFirst({ where: { memberId: existingMember.id, status: 'active' }, select: { id: true } }))) {
        await tx.savingsAccount.create({
          data: { memberId: existingMember.id, accountNo: generateRef('SAV') },
        });
      }
      return existingMember;
    });
  }

  return prisma.$transaction(async (tx) => {
    const member = await tx.member.create({
      data: {
        memberNo: generateRef('MEM'),
        ...lennyJustinProfile,
        status: 'active',
      },
    });
    await tx.savingsAccount.create({
      data: { memberId: member.id, accountNo: generateRef('SAV') },
    });
    await tx.user.create({
      data: {
        fullName: lennyJustinProfile.fullName,
        email: lennyJustinProfile.email,
        role: 'member',
        isActive: true,
        passwordChangeRequired: false,
        passwordHash,
        memberId: member.id,
      },
    });
    return member;
  });
}

async function ensureLennyJustinLoanHistory(member, reviewedBy) {
  const interestRate = Number(process.env.DEFAULT_LOAN_INTEREST_RATE || 12);
  const approvedInterest = Math.round(50000 * (interestRate / 100));
  const approvedTotal = 50000 + approvedInterest;
  const approvedNote = 'DEMO-LENNY-JUSTIN-APPROVED-AND-REPAID';
  let approvedLoan = await prisma.loan.findFirst({
    where: { memberId: member.id, applicationNote: approvedNote },
    select: { id: true, principal: true, totalRepayable: true, status: true },
  });

  if (!approvedLoan) {
    approvedLoan = await prisma.loan.create({
      data: {
        loanNo: generateRef('LOAN'),
        memberId: member.id,
        principal: 50000n,
        interestRate,
        termMonths: 12,
        totalInterest: BigInt(approvedInterest),
        totalRepayable: BigInt(approvedTotal),
        outstandingBalance: 0n,
        status: 'repaid',
        approvedBy: reviewedBy,
        disbursedAt: new Date(),
        applicationNote: approvedNote,
      },
      select: { id: true, principal: true, totalRepayable: true, status: true },
    });
  }

  const rejectedNote = 'DEMO-LENNY-JUSTIN-REJECTED-1000000';
  if (!(await prisma.loan.findFirst({
    where: { memberId: member.id, applicationNote: rejectedNote },
    select: { id: true },
  }))) {
    await prisma.loan.create({
      data: {
        loanNo: generateRef('LOAN'),
        memberId: member.id,
        principal: 1000000n,
        interestRate,
        termMonths: 12,
        totalRepayable: 1000000n,
        outstandingBalance: 0n,
        status: 'rejected',
        applicationNote: rejectedNote,
      },
    });
  }

  const disbursementReference = 'DEMO-LENNY-JUSTIN-DISBURSEMENT-50000';
  if (!(await prisma.transaction.findUnique({ where: { reference: disbursementReference }, select: { id: true } }))) {
    await prisma.transaction.create({
      data: {
        reference: disbursementReference,
        memberId: member.id,
        loanId: approvedLoan.id,
        type: 'loan_disbursement',
        amount: 50000n,
        channel: 'cash',
        description: 'Demo-only sample loan disbursement. No real funds were issued.',
        createdBy: reviewedBy,
      },
    });
  }

  const repaymentReference = 'DEMO-LENNY-JUSTIN-REPAYMENT-INCLUDING-INTEREST';
  const [repayment, repaymentTransaction] = await Promise.all([
    prisma.loanRepayment.findUnique({ where: { reference: repaymentReference }, select: { id: true } }),
    prisma.transaction.findUnique({ where: { reference: repaymentReference }, select: { id: true } }),
  ]);
  if (!repayment || !repaymentTransaction) {
    await prisma.$transaction(async (tx) => {
      if (!repayment) {
        await tx.loanRepayment.create({
          data: { loanId: approvedLoan.id, amount: approvedLoan.totalRepayable, reference: repaymentReference },
        });
      }
      if (!repaymentTransaction) {
        await tx.transaction.create({
          data: {
            reference: repaymentReference,
            memberId: member.id,
            loanId: approvedLoan.id,
            type: 'loan_repayment',
            amount: approvedLoan.totalRepayable,
            balanceAfter: 0n,
            channel: 'cash',
            description: `Demo-only sample repayment of KES ${Number(approvedLoan.totalRepayable).toLocaleString('en-KE')} including sample interest. No real money was paid.`,
            createdBy: reviewedBy,
          },
        });
      }
    });
  }
}

async function ensureDemoLoanActivity(member, reviewedBy) {
  const loan = await ensureLoanForMember(prisma, member, 35000, 'active');
  const disbursementReference = 'DEMO-LOAN-JUSTIN-DISBURSEMENT';
  if (!(await prisma.transaction.findUnique({ where: { reference: disbursementReference }, select: { id: true } }))) {
    await prisma.transaction.create({
      data: {
        reference: disbursementReference,
        memberId: member.id,
        loanId: loan.id,
        type: 'loan_disbursement',
        amount: loan.principal,
        channel: 'cash',
        description: 'Demo-only sample loan disbursement. No real funds were issued.',
        createdBy: reviewedBy,
      },
    });
  }

  const repaymentReference = 'DEMO-LOAN-JUSTIN-REPAYMENT';
  if (await prisma.loanRepayment.findUnique({ where: { reference: repaymentReference }, select: { id: true } })) return;

  await prisma.$transaction(async (tx) => {
    const currentLoan = await tx.loan.findUnique({ where: { id: loan.id } });
    const amount = 5000n;
    if (currentLoan.status !== 'active' || currentLoan.outstandingBalance < amount) return;
    const remainingBalance = currentLoan.outstandingBalance - amount;
    await tx.loan.update({
      where: { id: currentLoan.id },
      data: { outstandingBalance: remainingBalance },
    });
    await tx.loanRepayment.create({
      data: { loanId: currentLoan.id, amount, reference: repaymentReference },
    });
    await tx.transaction.create({
      data: {
        reference: repaymentReference,
        memberId: member.id,
        loanId: currentLoan.id,
        type: 'loan_repayment',
        amount,
        balanceAfter: remainingBalance,
        channel: 'cash',
        description: 'Demo-only sample loan repayment. No real money was paid.',
        createdBy: reviewedBy,
      },
    });
  });
}

try {
  const [existingUsers, existingMembers] = await Promise.all([
    prisma.user.findMany({
      where: { email: { in: allEmails } },
      select: { fullName: true, email: true, role: true, memberId: true },
    }),
    prisma.member.findMany({
      where: {
        OR: [
          { email: { in: members.map(({ email }) => email) } },
          { phone: { in: members.map(({ phone }) => phone) } },
          { nationalId: { in: members.map(({ nationalId }) => nationalId) } },
        ],
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        nationalId: true,
        accounts: { select: { id: true } },
      },
    }),
  ]);

  if (existingUsers.length || existingMembers.length) {
    const expectedAccounts = [
      ...administrators.map(({ fullName, email, role }) => ({ fullName, email, role, memberId: null })),
      ...staff.map(({ fullName, email, role }) => ({ fullName, email, role, memberId: null })),
      ...members.map(({ fullName, email }) => ({ fullName, email, role: 'member' })),
    ];
    const previousExpectedAccounts = [
      ...staff.map(({ fullName, email, role }) => ({ fullName, email, role })),
      ...members.map(({ fullName, email }) => ({ fullName, email, role: 'member' })),
    ];
    const accountsMatch = expectedAccounts.every((expected) => {
      const actual = existingUsers.find((user) => user.email === expected.email);
      return actual
        && actual.fullName === expected.fullName
        && actual.role === expected.role;
    });
    const previousAccountsMatch = previousExpectedAccounts.every((expected) => {
      const actual = existingUsers.find((user) => user.email === expected.email);
      return actual
        && actual.fullName === expected.fullName
        && actual.role === expected.role;
    });
    const membersMatch = members.every((expected) => {
      const actual = existingMembers.find((member) => member.email === expected.email);
      const portalUser = existingUsers.find((user) => user.email === expected.email);
      return actual
        && actual.fullName === expected.fullName
        && actual.phone === expected.phone
        && actual.nationalId === expected.nationalId
        && actual.accounts.length === 1
        && portalUser?.role === 'member'
        && portalUser.memberId === actual.id;
    });

    const demoGuarantees = await prisma.guaranteeRequest.findMany({
      select: { id: true },
      take: 10,
    });

    const previousDemoSetIsComplete = existingUsers.length === previousExpectedAccounts.length
      && existingMembers.length === members.length
      && previousAccountsMatch
      && membersMatch;

    if (previousDemoSetIsComplete) {
      const passwordHash = await bcrypt.hash(demoPassword, 12);
      await prisma.user.create({
        data: {
          fullName: administrators[0].fullName,
          email: administrators[0].email,
          role: administrators[0].role,
          isActive: true,
          passwordChangeRequired: false,
          passwordHash,
        },
      });
      console.log('Added the demo administrator account to the existing complete demo set.');
    } else if (existingUsers.length === expectedAccounts.length
      && existingMembers.length === members.length
      && accountsMatch
      && membersMatch
      && demoGuarantees.length > 0) {
      console.log(`Demo accounts are present: ${administrators.length} administrator account, ${staff.length} staff accounts, ${members.length} member accounts, and sample guarantor records.`);
    } else if (existingUsers.length === expectedAccounts.length
      && existingMembers.length === members.length
      && accountsMatch
      && membersMatch) {
      console.log('Demo member accounts are present. Creating demo guarantor requests for the guarantor workflow.');
    } else {
      throw new Error('Some demo account identifiers already exist but do not match the complete expected demo set. No records were changed.');
    }
  } else {
    const passwordHash = await bcrypt.hash(demoPassword, 12);
    const accounts = [
      ...nonMemberAccounts,
      ...members.map((person) => ({ ...person, role: 'member' })),
    ];

    await prisma.$transaction(async (tx) => {
      for (const account of accounts.slice(0, nonMemberAccounts.length)) {
        await tx.user.create({
          data: {
            fullName: account.fullName,
            email: account.email,
            role: account.role,
            isActive: true,
            passwordChangeRequired: false,
            passwordHash,
          },
        });
      }

      for (const account of accounts.slice(nonMemberAccounts.length)) {
        const member = await tx.member.create({
          data: {
            memberNo: generateRef('MEM'),
            fullName: account.fullName,
            phone: account.phone,
            email: account.email,
            nationalId: account.nationalId,
            address: account.address,
            status: 'active',
          },
        });
        await tx.savingsAccount.create({
          data: { memberId: member.id, accountNo: generateRef('SAV') },
        });
        await tx.user.create({
          data: {
            fullName: account.fullName,
            email: account.email,
            role: 'member',
            isActive: true,
            passwordChangeRequired: false,
            passwordHash,
            memberId: member.id,
          },
        });
      }
    });

    console.log(`Created ${administrators.length} demo administrator account, ${staff.length} staff accounts, and ${members.length} demo member portal accounts.`);
  }

  const demoPasswordHash = await bcrypt.hash(demoPassword, 12);
  const demoAccounts = await prisma.user.findMany({
    where: { email: { in: allEmails } },
    select: { id: true, email: true },
  });
  for (const account of demoAccounts) {
    await prisma.user.update({
      where: { id: account.id },
      data: { passwordHash: demoPasswordHash, passwordChangeRequired: false, isActive: true },
    });
  }

  const demoReviewer = await prisma.user.findUnique({ where: { email: 'superadmin@sacco.local' }, select: { id: true } })
    || await prisma.user.findUnique({ where: { email: 'admin@sacco.local' }, select: { id: true } })
    || await prisma.user.findUnique({ where: { email: 'demo.admin@example.test' }, select: { id: true } });
  const justin = await prisma.member.findFirst({ where: { email: 'justin.demo@example.test' }, select: { id: true, memberNo: true, fullName: true } });
  const jane = await prisma.member.findFirst({ where: { email: 'jane.demo@example.test' }, select: { id: true, memberNo: true, fullName: true } });
  const alice = await prisma.member.findFirst({ where: { email: 'alice.demo@example.test' }, select: { id: true, memberNo: true, fullName: true } });

  const cashier = await prisma.user.findUnique({ where: { email: 'demo.cashier@example.test' }, select: { id: true } });
  for (const [index, expectedMember] of members.entries()) {
    const member = await prisma.member.findFirst({
      where: { email: expectedMember.email },
      select: { id: true, fullName: true },
    });
    if (member) await ensureDemoSavingsData(member, index, cashier?.id || null);
  }

  const lennyJustin = await ensureLennyJustinMemberAccount(demoPasswordHash);
  await ensureDemoSavingsData(lennyJustin, members.length, cashier?.id || null);

  if (justin && demoReviewer) {
    await ensureDemoLoanActivity(justin, demoReviewer.id);
  }

  if (demoReviewer) {
    await ensureLennyJustinLoanHistory(lennyJustin, demoReviewer.id);
  }

  if (demoReviewer && justin && jane && alice) {
    const aliceLoan = await ensureLoanForMember(prisma, alice, 35000, 'pending');
    const justinLoan = await prisma.loan.findFirst({
      where: { memberId: justin.id, status: 'active' },
      select: { id: true, principal: true, status: true },
    });

    if (aliceLoan && justinLoan) {
      const pendingGuarantee = await prisma.guaranteeRequest.findFirst({
        where: { loanId: aliceLoan.id, borrowerMemberId: alice.id, guarantorMemberId: jane.id },
        select: { id: true },
      });
      const approvedGuarantee = await prisma.guaranteeRequest.findFirst({
        where: { loanId: justinLoan.id, borrowerMemberId: justin.id, guarantorMemberId: jane.id },
        select: { id: true },
      });

      await prisma.$transaction(async (tx) => {
        if (!pendingGuarantee) {
          await tx.guaranteeRequest.create({
            data: {
              loanId: aliceLoan.id,
              borrowerMemberId: alice.id,
              guarantorMemberId: jane.id,
              amount: 18000n,
              status: 'pending',
            },
          });
        }
        if (!approvedGuarantee) {
          await tx.guaranteeRequest.create({
            data: {
              loanId: justinLoan.id,
              borrowerMemberId: justin.id,
              guarantorMemberId: jane.id,
              amount: 20000n,
              status: 'approved',
              respondedAt: new Date(),
              reviewedBy: demoReviewer.id,
              reviewedAt: new Date(),
              reviewNote: 'Demo approval for guarantor workflow.',
            },
          });
        }
      });

      console.log('Demo guarantor workflow is ready: Alice Demo has a pending request and Justin Demo has an approved record with Jane Demo.');
    }
  }

  console.log(`Demo ready: ${administrators.length} admin account, ${members.length + 1} member accounts, ${staff.length} staff roles, and sample ledger activity.`);
  console.log(`Demo login password: ${process.env.DEMO_ACCOUNT_PASSWORD ? 'configured in DEMO_ACCOUNT_PASSWORD' : 'SaccoDemo2026!'}`);
} finally {
  await prisma.$disconnect();
}
