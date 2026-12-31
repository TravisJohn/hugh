import {interviews} from './interviews.js';
export const activities = [
  {id:'metrics', format:'quiz', title:'Spot the metric', group:'Machine learning', color:'#ded8ff', minutes:1, steps:3,
    keywords:'spam model accuracy recall precision classification'},
  {id:'returns', format:'scenario', title:'The returns desk', group:'AI & LLMs', color:'#c7efde', minutes:2, steps:3,
    keywords:'RAG customer support retrieval policy shoes'},
  {id:'baskets', format:'article', title:'Mean vs median', group:'Statistics', color:'#ffe9a8', minutes:2,
    keywords:'average shopping basket outlier typical spend'}
];
export const topics = [
  ...['zscore','matrix','params','forest','databricks','elbow'].map(id=>interviews.find(t=>t.id===id)),
  ...activities,
  ...interviews.filter(t=>!['zscore','matrix','params','forest','databricks','elbow'].includes(t.id)),
  {id:'sql', title:'SQL essentials', group:'Data analytics', color:'#ded8ff', slides:[
    ['Ask a table a question', 'Imagine a table with one row per order. SQL lets you ask which products sold best on Saturday.'],
    ['Pick the columns', 'SELECT product, units FROM orders gives you just the product name and quantity from each order.'],
    ['Keep Saturday’s orders', 'Add a WHERE condition on the date. Only orders from the Saturday you chose reach the next step.'],
    ['Add up each product', 'GROUP BY product puts matching items together. SUM(units) counts how many of each item you sold.'],
    ['Bring the winner to the top', 'ORDER BY SUM(units) DESC puts the biggest total first. Now you can see Saturday’s bestseller.']
  ]},
  {id:'accuracy', title:'Model accuracy', group:'Machine learning', color:'#c7efde', slides:[
    ['How often is it right?', 'An email filter checks 100 messages. If it labels 90 correctly, its accuracy is 90%.'],
    ['Watch for an easy win', 'Suppose just 10 messages are spam. A filter that calls everything safe also gets 90% right.'],
    ['Count the misses', 'That filter lets all 10 spam messages through. Recall measures the share of actual spam it caught. Here, recall is zero.'],
    ['Check the false alarms', 'A different filter flags 10 messages. If eight are really spam, its precision is 80%.'],
    ['Choose what matters', 'If losing real mail hurts most, watch precision. If catching spam matters more, pay close attention to recall.']
  ]},
  {id:'normal', title:'Normal distribution', group:'Statistics', color:'#ffe9a8', slides:[
    ['Why a bell?', 'Imagine repeating a measurement many times. Small errors often cluster near zero, with fewer large errors on either side.'],
    ['Find the centre', 'In a normal distribution the mean sits at the peak. Half the observations fall on each side.'],
    ['Measure the spread', 'Standard deviation describes how far values typically stray from the mean. A larger one makes the bell wider.'],
    ['Read the middle', 'About 68% of a normal distribution falls within one standard deviation of the mean. About 95% falls within two.'],
    ['Check the shape first', 'Delivery times can have a long tail of late arrivals. Plot the data before assuming it follows a bell curve.']
  ]},
  {id:'ab', title:'A/B testing', group:'Data analytics', color:'#ffd9dc', slides:[
    ['Compare two versions', 'Will a shorter checkout help people finish their orders? Keep the current version as A and try a shorter version as B.'],
    ['Split at random', 'Randomly assign each shopper to one version. Keep them on that version when they return.'],
    ['Pick a fair measure', 'Before starting, choose a metric and a sample size. Compare the share of shoppers who complete checkout in each group.'],
    ['Look beyond the lead', 'A small lead can happen by chance. Check how uncertain the difference is before rolling out the new checkout.']
  ]},
  {id:'vectors', title:'Text embeddings', group:'AI & LLMs', color:'#cbe7ff', slides:[
    ['Search by meaning', 'A shopper types “send it back”. A search engine can match that phrase to “returns” even though the words differ.'],
    ['Turn words into numbers', 'An embedding model turns each phrase into a list of numbers. Think of the list as coordinates on a map.'],
    ['Look for neighbours', 'On a good map, “send it back” sits close to “returns”. “Track my parcel” might land farther away.'],
    ['Read the results', 'Similarity gives you candidates. Check the passages themselves to see whether they answer the question.']
  ]},
  {id:'rag', title:'Building RAG', group:'AI & LLMs', color:'#ffdfc6', slides:[
    ['Give AI an open book', '“Can I return these shoes?” The answer depends on the store. Retrieval-augmented generation (RAG) lets AI look up the policy before it replies.'],
    ['Split the handbook', 'Break the store handbook into short passages called chunks. Keep the section name with each one so you can trace an answer back.'],
    ['Make a map of meaning', 'Turn each chunk into a list of numbers called an embedding. Store these so you can find passages with similar meanings.'],
    ['Find the right passage', 'Map the question the same way. Search nearby chunks for a match. Here, the returns policy beats shipping and payments.'],
    ['Give the model evidence', 'The policy says “Return unworn shoes within 30 days.” Send that passage with the question and ask the model to stick to the evidence.'],
    ['Answer with a source', '“Yes, if the shoes are unworn and it’s within 30 days.” A citation lets the shopper check the answer. Even with RAG, AI can make mistakes.']
  ]}
];
export const topic = id => topics.find(t => t.id === id);
export const groups = ['All topics','Statistics','ML charts','Tuning','ML models','Tools','AI & LLMs','Machine learning','Data analytics'];
