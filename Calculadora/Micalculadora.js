
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question('Ingresa el primer número: ', (input1) => {
  const num1 = parseFloat(input1);
  rl.question('Ingresa el segundo número: ', (input2) => {
    const num2 = parseFloat(input2);

    if (!isNaN(num1) && !isNaN(num2)) {
      let suma = num1 + num2;
      let resta = num1 - num2;
      let multiplicacion = num1 * num2;
      let division = num2 !== 0 ? num1 / num2 : 'No se puede dividir por cero.';

      console.log('--- Resultados de la calculadora ---');
      console.log('Suma: ' + suma);
      console.log('Resta: ' + resta);
      console.log('Multiplicación: ' + multiplicacion);
      console.log('División: ' + division);
      console.log('-------------------------------------');
    } else {
      console.log('Error: Por favor, ingresa solo números.');
    }
    rl.close();
  });
});