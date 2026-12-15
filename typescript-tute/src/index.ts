//type inference
// const name = "John";
const age = 32;
const salary = [25000, 12000, 35000];

const name = (name: String, age: Number)=>console.log(`Hello, ${name} age : ${age}`);

name("Ankush",22);