const definitions=[
 ['money-foundations','Money foundations','Build a budget and understand cash flow.',[
  ['Cash flow','Track money coming in and going out over the same period. Separate essential expenses from flexible spending. A surplus can fund savings.'],
  ['Emergency savings','An emergency fund helps cover unexpected essential costs. Start with an achievable amount and keep it accessible.'],
  ['Borrowing','Interest and fees increase the cost of borrowing. Compare total repayment and dates, and protect your banking details.']
 ],['What is a cash-flow surplus?',['Income exceeds expenses','Expenses exceed income','A loan approval'],0]],
 ['inflation-interest','Inflation and compound interest','Explore how prices and savings change over time.',[
  ['Inflation','Inflation is a rise in the overall price level. If prices rise faster than your income, purchasing power falls.'],
  ['Compounding','With compound interest, interest can itself earn interest. For annual compounding without deposits, future value equals principal multiplied by (1 + rate) to the number of years.'],
  ['Real returns','A nominal return is measured in money terms. An approximate real return subtracts inflation. More precisely, divide one plus the nominal rate by one plus inflation, then subtract one.']
 ],['If prices rise faster than income, purchasing power usually',['Rises','Falls','Stays identical'],1]],
 ['investing-risk','Investing and risk','Understand diversification, fees and uncertainty.',[
  ['Assets','Shares represent ownership in a company. Bonds are debt obligations. Funds can hold a collection of assets. All have different risks.'],
  ['Diversification','Holding different types of assets can reduce some risks, although it cannot prevent all losses.'],
  ['Costs and scams','Fees reduce returns. Promises of guaranteed high returns and pressure to act quickly are warning signs. Verify providers with the relevant regulator.']
 ],['Does diversification eliminate all risk?',['Yes','No','Only over one year'],1]],
 ['digital-money','Digital money and financial safety','Recognise digital payment risks and protect accounts.',[
  ['Payments','Electronic transfers move money between accounts. Check the recipient and amount before confirming.'],
  ['Fraud','Never share PINs or one-time passwords. Contact your bank through its official app or a number you already trust if a message seems suspicious.'],
  ['Digital assets','Crypto assets can be volatile and may lack protections available to bank deposits. Learn how custody and transaction fees work before taking any risk.']
 ],['What should you do with a bank OTP?',['Share it with a caller','Keep it private','Post it to verify an account'],1]],
 ['economy-data','Reading economic data','Interpret rates, dates and public statistics.',[
  ['Interest rates','Policy rates influence borrowing and saving conditions. Changes affect households and businesses differently.'],
  ['Statistics','A percentage describes a share or change relative to a base. A rise from 4% to 5% is one percentage point.'],
  ['Source checks','Read the publication date, measurement period and source. Compare figures using the same units and definitions.']
 ],['A change from 4% to 5% is',['One percentage point','Five percentage points','A 1% relative increase'],0]],
 ['money-entrepreneurship','Money for a small business','Practise pricing, costs and record keeping.',[
  ['Revenue and costs','Revenue is money earned from sales. Profit is revenue minus costs. Track both over the same period.'],
  ['Break-even','If each item sells for R50 and costs R30 to make, the contribution is R20. Divide fixed costs by contribution to estimate break-even units.'],
  ['Records','Keep dated records of sales and expenses. Separate personal and business spending and check applicable tax guidance with SARS.']
 ],['Revenue minus expenses equals',['Profit or loss','Interest rate','Inflation'],0]]
];
export const moneyCourses=definitions.map(([id,title,summary,lessons,quiz])=>({
 id, title, summary, level:'Beginner', durationMinutes:20,
 lessons:lessons.map(([title,body],i)=>({id:id+'-'+i,title,body})),
 quiz:[{q:quiz[0],options:quiz[1],answer:quiz[2]}]
}));