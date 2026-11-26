export const seedQuizzes = [
  {
    id: "q-web-01", title: "Web Development Essentials", category: "Technology",
    description: "HTML, CSS, JavaScript and the ideas that power the modern web.",
    difficulty: "Beginner", duration: 8, isActive: true, plays: 128, color: "violet",
    questions: [
      { id: "w1", text: "Which HTML element is used for the largest heading?", marks: 1, options: [{id:"w1a",text:"<h6>",correct:false},{id:"w1b",text:"<heading>",correct:false},{id:"w1c",text:"<h1>",correct:true},{id:"w1d",text:"<head>",correct:false}] },
      { id: "w2", text: "Which CSS property changes the text color?", marks: 1, options: [{id:"w2a",text:"font-style",correct:false},{id:"w2b",text:"color",correct:true},{id:"w2c",text:"background",correct:false},{id:"w2d",text:"text-size",correct:false}] },
      { id: "w3", text: "Which keyword declares a block-scoped variable that can be reassigned?", marks: 1, options: [{id:"w3a",text:"const",correct:false},{id:"w3b",text:"static",correct:false},{id:"w3c",text:"var only",correct:false},{id:"w3d",text:"let",correct:true}] },
      { id: "w4", text: "What does CSS stand for?", marks: 1, options: [{id:"w4a",text:"Cascading Style Sheets",correct:true},{id:"w4b",text:"Computer Styled Sections",correct:false},{id:"w4c",text:"Creative Styling System",correct:false},{id:"w4d",text:"Colorful Style Syntax",correct:false}] },
      { id: "w5", text: "Which method converts a JSON string into a JavaScript object?", marks: 1, options: [{id:"w5a",text:"JSON.stringify()",correct:false},{id:"w5b",text:"JSON.parse()",correct:true},{id:"w5c",text:"JSON.convert()",correct:false},{id:"w5d",text:"Object.toJSON()",correct:false}] }
    ]
  },
  {
    id: "q-logic-02", title: "Logic & Problem Solving", category: "Aptitude",
    description: "Sharpen your reasoning with patterns, logic and quick calculations.",
    difficulty: "Intermediate", duration: 10, isActive: true, plays: 94, color: "cyan",
    questions: [
      { id: "l1", text: "Find the next number: 2, 6, 12, 20, 30, ...", marks: 1, options: [{id:"l1a",text:"36",correct:false},{id:"l1b",text:"40",correct:false},{id:"l1c",text:"42",correct:true},{id:"l1d",text:"44",correct:false}] },
      { id: "l2", text: "If all Bloops are Razzies and all Razzies are Lazzies, which statement must be true?", marks: 1, options: [{id:"l2a",text:"All Lazzies are Bloops",correct:false},{id:"l2b",text:"All Bloops are Lazzies",correct:true},{id:"l2c",text:"No Bloops are Lazzies",correct:false},{id:"l2d",text:"Some Razzies are not Bloops",correct:false}] },
      { id: "l3", text: "A shirt costs ₹800 after a 20% discount. What was its original price?", marks: 1, options: [{id:"l3a",text:"₹900",correct:false},{id:"l3b",text:"₹960",correct:false},{id:"l3c",text:"₹1,000",correct:true},{id:"l3d",text:"₹1,200",correct:false}] },
      { id: "l4", text: "Which number is the odd one out?", marks: 1, options: [{id:"l4a",text:"16",correct:false},{id:"l4b",text:"25",correct:false},{id:"l4c",text:"36",correct:false},{id:"l4d",text:"48",correct:true}] },
      { id: "l5", text: "A is taller than B. C is taller than A. Who is the shortest?", marks: 1, options: [{id:"l5a",text:"A",correct:false},{id:"l5b",text:"B",correct:true},{id:"l5c",text:"C",correct:false},{id:"l5d",text:"Cannot be determined",correct:false}] }
    ]
  },
  {
    id: "q-science-03", title: "Science: The Big Picture", category: "Science",
    description: "A quick tour through physics, biology and the natural world.",
    difficulty: "Beginner", duration: 7, isActive: true, plays: 76, color: "amber",
    questions: [
      { id: "s1", text: "Which planet is known as the Red Planet?", marks: 1, options: [{id:"s1a",text:"Venus",correct:false},{id:"s1b",text:"Mars",correct:true},{id:"s1c",text:"Jupiter",correct:false},{id:"s1d",text:"Mercury",correct:false}] },
      { id: "s2", text: "What is the chemical symbol for gold?", marks: 1, options: [{id:"s2a",text:"Ag",correct:false},{id:"s2b",text:"Gd",correct:false},{id:"s2c",text:"Au",correct:true},{id:"s2d",text:"Go",correct:false}] },
      { id: "s3", text: "Which part of a plant mainly absorbs water from soil?", marks: 1, options: [{id:"s3a",text:"Leaves",correct:false},{id:"s3b",text:"Stem",correct:false},{id:"s3c",text:"Flowers",correct:false},{id:"s3d",text:"Roots",correct:true}] },
      { id: "s4", text: "What is the approximate speed of light in a vacuum?", marks: 1, options: [{id:"s4a",text:"300,000 km/s",correct:true},{id:"s4b",text:"30,000 km/s",correct:false},{id:"s4c",text:"3,000 km/s",correct:false},{id:"s4d",text:"3,000,000 km/s",correct:false}] }
    ]
  }
];

export const demoUsers = [
  { id: "demo-admin", name: "Alex Morgan", email: "admin@nebula.demo", password: "Admin@123", role: "admin" },
  { id: "demo-student", name: "Sam Taylor", email: "student@nebula.demo", password: "Student@123", role: "student" }
];

export const starterResults = [
  { id: "r-1", userId: "demo-student", userName: "Sam Taylor", quizId: "q-web-01", quizTitle: "Web Development Essentials", score: 4, total: 5, percentage: 80, date: new Date(Date.now()-86400000*2).toISOString(), duration: 312 },
  { id: "r-2", userId: "demo-student", userName: "Sam Taylor", quizId: "q-science-03", quizTitle: "Science: The Big Picture", score: 3, total: 4, percentage: 75, date: new Date(Date.now()-86400000).toISOString(), duration: 245 }
];