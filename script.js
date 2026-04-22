const isLocal = window.location.protocol === 'file:';

async function login() {
    const user = document.getElementById("user").value;
    const pass = document.getElementById("pass").value;

    if (!user || !pass) {
        Swal.fire({
            icon: 'warning',
            title: 'Faltan datos',
            text: 'Por favor ingresa usuario y contraseña.',
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
        return;
    }

    if (isLocal) {
        localStorage.setItem("user", user);
        await Swal.fire({
            icon: 'success',
            title: `¡Hola, ${user}!`,
            text: 'Has iniciado sesión correctamente.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 1500,
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
        window.location.href = "index.html";
        return;
    }

    try {
        const res = await fetch('/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user: user, password: pass })
        });

        const data = await res.json();
        if (res.ok) {
            localStorage.setItem("user", data.user || user);
            
            await Swal.fire({
                icon: 'success',
                title: `¡Hola, ${data.user || user}!`,
                text: 'Has iniciado sesión correctamente.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 1500,
                background: 'rgba(30, 30, 30, 0.9)',
                color: '#fff'
            });
            
            window.location.href = "index.html";
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: data.error || "Credenciales incorrectas",
                background: 'rgba(30, 30, 30, 0.9)',
                color: '#fff'
            });
        }
    } catch (error) {
        // Fallback en caso de que el fetch falle y el servidor backend no esté
        localStorage.setItem("user", user);
        await Swal.fire({
            icon: 'success',
            title: `¡Hola, ${user}!`,
            text: 'Modo local activado sin servidor.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 1500,
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
        window.location.href = "index.html";
    }
}

function logout() {
    localStorage.removeItem("user");
    
    Swal.fire({
        icon: 'info',
        title: 'Sesión cerrada',
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 1500,
        background: 'rgba(30, 30, 30, 0.9)',
        color: '#fff'
    }).then(() => {
        window.location.href = "login.html";
    });
}

// Utilidades para LocalStorage CRUD
function getLocalTasks() {
    return JSON.parse(localStorage.getItem("tareas") || "[]");
}
function saveLocalTasks(tasks) {
    localStorage.setItem("tareas", JSON.stringify(tasks));
}

async function crearTarea() {
    const tareaInput = document.getElementById("tarea");
    const titulo = tareaInput.value;
    
    if (!titulo.trim()) {
        Swal.fire({
            icon: 'warning',
            title: 'Tarea vacía',
            text: 'Debes escribir algo antes de agregar la tarea.',
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
        return;
    }

    if (isLocal || !localStorage.getItem("server_active")) {
        const tasks = getLocalTasks();
        const newId = tasks.length > 0 ? Math.max(...tasks.map(t => t[0])) + 1 : 1;
        tasks.push([newId, titulo]);
        saveLocalTasks(tasks);
    } else {
        try {
            await fetch('/tareas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titulo: titulo })
            });
        } catch (e) {
            console.error("Error conectando al backend", e);
        }
    }

    tareaInput.value = "";
    cargarTareas();
}

async function cargarTareas() {
    if (!document.getElementById("lista")) return;

    let tareas = [];
    
    if (isLocal) {
        tareas = getLocalTasks();
    } else {
        try {
            const res = await fetch('/tareas');
            tareas = await res.json();
            localStorage.setItem("server_active", "true");
        } catch (e) {
            console.error("Servidor no disponible, cargando locales");
            localStorage.removeItem("server_active");
            tareas = getLocalTasks();
        }
    }

    const lista = document.getElementById("lista");
    lista.innerHTML = "";

    tareas.forEach(t => {
        const li = document.createElement("li");

        const span = document.createElement("span");
        span.textContent = t[1];

        const btnGroup = document.createElement("div");
        btnGroup.className = "task-actions";

        const btnEdit = document.createElement("button");
        btnEdit.innerHTML = '<i class="fa-solid fa-pen-to-square"></i>';
        btnEdit.className = "action-btn btn-edit";
        btnEdit.title = "Editar";
        btnEdit.onclick = () => editarTarea(t[0], t[1]);

        const btnDel = document.createElement("button");
        btnDel.innerHTML = '<i class="fa-solid fa-trash"></i>';
        btnDel.className = "action-btn btn-delete";
        btnDel.title = "Eliminar";
        btnDel.onclick = () => eliminarTarea(t[0]);

        btnGroup.appendChild(btnEdit);
        btnGroup.appendChild(btnDel);

        li.appendChild(span);
        li.appendChild(btnGroup);
        lista.appendChild(li);
    });
}

async function eliminarTarea(id) {
    const result = await Swal.fire({
        title: '¿Eliminar tarea?',
        text: "Esta acción no se puede deshacer.",
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sí, eliminar',
        cancelButtonText: 'Cancelar',
        background: 'rgba(30, 30, 30, 0.9)',
        color: '#fff'
    });

    if (result.isConfirmed) {
        if (isLocal || !localStorage.getItem("server_active")) {
            let tasks = getLocalTasks();
            tasks = tasks.filter(t => t[0] !== id);
            saveLocalTasks(tasks);
        } else {
            try {
                await fetch(`/tareas/${id}`, { method: 'DELETE' });
            } catch(e) {}
        }
        
        cargarTareas();
        Swal.fire({
            icon: 'success',
            title: 'Eliminada',
            text: 'La tarea ha sido eliminada.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
    }
}

async function editarTarea(id, tituloActual) {
    const { value: nuevoTitulo } = await Swal.fire({
        title: 'Editar Tarea',
        input: 'text',
        inputValue: tituloActual,
        showCancelButton: true,
        confirmButtonText: 'Guardar',
        cancelButtonText: 'Cancelar',
        background: 'rgba(30, 30, 30, 0.9)',
        color: '#fff',
        inputValidator: (value) => {
            if (!value || !value.trim()) {
                return '¡El título no puede estar vacío!'
            }
        }
    });

    if (nuevoTitulo && nuevoTitulo.trim() !== "") {
        if (isLocal || !localStorage.getItem("server_active")) {
            let tasks = getLocalTasks();
            const taskIndex = tasks.findIndex(t => t[0] === id);
            if(taskIndex > -1){
                tasks[taskIndex][1] = nuevoTitulo;
                saveLocalTasks(tasks);
            }
        } else {
            try {
                await fetch(`/tareas/${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ titulo: nuevoTitulo })
                });
            } catch(e){}
        }
        
        cargarTareas();
        Swal.fire({
            icon: 'success',
            title: 'Actualizada',
            text: 'La tarea ha sido modificada.',
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            background: 'rgba(30, 30, 30, 0.9)',
            color: '#fff'
        });
    }
}
