
const readline = require('readline');
const { initializeApp } = require('firebase/app');
const { getAuth, signInAnonymously, signInWithCustomToken } = require('firebase/auth');
const { getFirestore, collection, addDoc, getDocs, doc, updateDoc, deleteDoc, Timestamp } = require('firebase/firestore');



const firebaseConfig = {
  apiKey: "AIzaSyB6nLzdjzyiocj97vYhpT3hzLxXyCCuS9I",
  authDomain: "listadetareas-55b29.firebaseapp.com",
  projectId: "listadetareas-55b29",
  storageBucket: "listadetareas-55b29.firebasestorage.app",
  messagingSenderId: "456856623229",
  appId: "1:456856623229:web:fc85313c8a8ff70f41b914",
  measurementId: "G-BDQXG9SBWR"
};

const appId = "default-app-id";
const initialAuthToken = undefined;

let app, auth, db;
let userId = null;
let tasks = [];


const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> ',
});

const question = (query) => new Promise(resolve => rl.question(query, resolve));


const initializeFirebase = async () => {
    try {
        app = initializeApp(firebaseConfig);
        auth = getAuth(app);
        db = getFirestore(app);

        if (initialAuthToken) {
            await signInWithCustomToken(auth, initialAuthToken);
        } else {
            await signInAnonymously(auth);
        }
        userId = auth.currentUser.uid;
        console.log("Conectado a Firebase con éxito.");
    } catch (error) {
        console.error("Error al inicializar Firebase:", error);
        process.exit(1);
    }
};

const showModal = (message) => {
    console.log(`\n--- MENSAJE ---\n${message}\n---------------`);
};

const formatDate = (date) => {
    if (!date) return 'Sin datos';
    const d = date instanceof Timestamp ? date.toDate() : new Date(date);
    return d.toLocaleString('es-AR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const getDifficultyStars = (difficulty) => {
    const value = parseInt(difficulty, 10);
    return '⭐'.repeat(value) || '---';
};

const fetchTasks = async () => {
    const tasksCollectionRef = collection(db, `/artifacts/${appId}/users/${userId}/tasks`);
    const querySnapshot = await getDocs(tasksCollectionRef);
    tasks = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
};

const mainMenu = async () => {
    console.log("\n--- Menú Principal ---");
    console.log("1. Ver Mis Tareas");
    console.log("2. Buscar una Tarea");
    console.log("3. Agregar una Tarea");
    console.log("0. Salir");
    const choice = await question("Selecciona una opción: ");
    return choice;
};

const handleMainMenu = async () => {
    while (true) {
        const choice = await mainMenu();
        switch (choice) {
            case '1':
                await handleViewTasksMenu();
                break;
            case '2':
                await handleSearchTasksMenu();
                break;
            case '3':
                await handleAddTask();
                break;
            case '0':
                console.log("Saliendo...");
                rl.close();
                return;
            default:
                showModal("Opción no válida. Inténtalo de nuevo.");
                break;
        }
    }
};

const handleViewTasksMenu = async () => {
    console.log("\n--- Ver Mis Tareas ---");
    console.log("1. Ver todas las tareas");
    console.log("2. Ver tareas Pendientes");
    console.log("3. Ver tareas En Curso");
    console.log("4. Ver tareas Terminadas");
    console.log("0. Volver al menú principal");
    const choice = await question("Selecciona una opción de filtro: ");

    let filterStatus = 'all';
    switch (choice) {
        case '1': filterStatus = 'all'; break;
        case '2': filterStatus = 'Pendiente'; break;
        case '3': filterStatus = 'En Curso'; break;
        case '4': filterStatus = 'Terminada'; break;
        case '0': return;
        default:
            showModal("Opción no válida. Volviendo al menú principal.");
            return;
    }

    await listTasks(filterStatus);
};

const listTasks = async (filterStatus, searchTerm = '') => {
    await fetchTasks();
    let filteredTasks = tasks.filter(task => {
        const matchesSearch = searchTerm ? task.title.toLowerCase().includes(searchTerm.toLowerCase()) : true;
        const matchesFilter = filterStatus === 'all' || task.status === filterStatus;
        return matchesSearch && matchesFilter;
    });

    console.log("\n--- Listado de Tareas ---");
    if (filteredTasks.length === 0) {
        console.log("No se encontraron tareas.");
    } else {
        filteredTasks.forEach((task, index) => {
            console.log(`${index + 1}. Título: ${task.title} | Estado: ${task.status}`);
        });
    }

    const taskChoice = await question("\nIngresa el número de una tarea para ver detalles (0 para volver): ");
    const index = parseInt(taskChoice, 10) - 1;
    if (index >= 0 && index < filteredTasks.length) {
        await handleTaskDetails(filteredTasks[index]);
    } else if (taskChoice === '0') {
        return;
    } else {
        showModal("Opción no válida. Volviendo...");
    }
};

const handleSearchTasksMenu = async () => {
    console.log("\n--- Buscar Tarea ---");
    const searchTerm = await question("Ingresa una palabra clave para buscar: ");
    await listTasks('all', searchTerm);
};

const handleAddTask = async () => {
    console.log("\n--- Agregar una Tarea ---");
    const title = await question("Título de la tarea (obligatorio): ");
    if (!title) {
        showModal("El título es obligatorio.");
        return;
    }

    const description = await question("Descripción (opcional): ") || '';
    const dueDateInput = await question("Fecha de vencimiento (YYYY-MM-DD) (opcional): ");
    const dueDate = dueDateInput ? new Date(dueDateInput) : null;

    console.log("Selecciona la dificultad:");
    console.log("1. Fácil");
    console.log("2. Medio");
    console.log("3. Difícil");
    const difficultyChoice = await question("Dificultad (1, 2 o 3): ");
    const difficulty = parseInt(difficultyChoice, 10) || 1;

    try {
        await addDoc(collection(db, `/artifacts/${appId}/users/${userId}/tasks`), {
            title,
            description,
            status: 'Pendiente',
            difficulty,
            dueDate,
            creationDate: new Date(),
            lastEditedDate: new Date(),
        });
        showModal("¡Tarea creada!");
    } catch (e) {
        console.error("Error al agregar la tarea:", e);
        showModal("Error al agregar la tarea.");
    }
};

const handleTaskDetails = async (task) => {
    console.log("\n--- Detalles de la Tarea ---");
    console.log(`Título: ${task.title}`);
    console.log(`Descripción: ${task.description || 'Sin datos'}`);
    console.log(`Estado: ${task.status}`);
    console.log(`Dificultad: ${getDifficultyStars(task.difficulty)}`);
    console.log(`Fecha de Creación: ${formatDate(task.creationDate)}`);
    console.log(`Última Edición: ${formatDate(task.lastEditedDate)}`);
    console.log(`Vencimiento: ${formatDate(task.dueDate) || 'Sin datos'}`);

    const choice = await question("\n'e' para editar, 'd' para eliminar, o cualquier otra tecla para volver: ");
    if (choice === 'e') {
        await handleEditTask(task);
    } else if (choice === 'd') {
        await handleDeleteTask(task);
    }
};

const handleEditTask = async (task) => {
    console.log("\n--- Editar Tarea ---");
    console.log(`Valores actuales:`);
    console.log(`Título: ${task.title}`);
    console.log(`Descripción: ${task.description || 'Sin datos'}`);
    console.log(`Estado: ${task.status}`);
    console.log(`Dificultad: ${task.difficulty}`);
    console.log(`Vencimiento: ${formatDate(task.dueDate) || 'Sin datos'}`);

    const newTitle = await question("Nuevo título (dejar en blanco para no cambiar): ") || task.title;
    const newDescription = await question("Nueva descripción (dejar en blanco para no cambiar): ") || task.description;

    console.log("Selecciona el nuevo estado:");
    const newStatusChoice = await question(`1. Pendiente, 2. En Curso, 3. Terminada, 4. Cancelada (dejar en blanco para no cambiar): `);
    const newStatus = newStatusChoice ? ['Pendiente', 'En Curso', 'Terminada', 'Cancelada'][parseInt(newStatusChoice, 10) - 1] : task.status;

    const newDifficultyChoice = await question("Nueva dificultad (1, 2 o 3) (dejar en blanco para no cambiar): ");
    const newDifficulty = newDifficultyChoice ? parseInt(newDifficultyChoice, 10) : task.difficulty;

    const newDueDateInput = await question("Nueva fecha de vencimiento (YYYY-MM-DD) (dejar en blanco para no cambiar): ");
    const newDueDate = newDueDateInput ? new Date(newDueDateInput) : task.dueDate;

    try {
        await updateDoc(doc(db, `/artifacts/${appId}/users/${userId}/tasks`, task.id), {
            title: newTitle,
            description: newDescription,
            status: newStatus,
            difficulty: newDifficulty,
            dueDate: newDueDate,
            lastEditedDate: new Date(),
        });
        showModal("¡Tarea editada!")
    } catch (e) {
        console.error("Error al editar la tarea:", e);
        showModal("Error al editar la tarea.");
    }
};

const handleDeleteTask = async (task) => {
    const confirm = await question(`¿Estás seguro de que quieres eliminar la tarea "${task.title}"? (s/n): `);
    if (confirm.toLowerCase() === 's') {
        try {
            await deleteDoc(doc(db, `/artifacts/${appId}/users/${userId}/tasks`, task.id));
            showModal("Tarea eliminada.");
        } catch (e) {
            console.error("Error al eliminar la tarea:", e);
            showModal("Error al eliminar la tarea.");
        }
    } else {
        showModal("Operación cancelada.");
    }
};


(async () => {
    console.log("Iniciando la aplicación de tareas....")
    await initializeFirebase();
    await handleMainMenu();
})();