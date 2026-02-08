const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs').promises;
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');



const app = express();
app.use(bodyParser.json());

const SECRET = 'cafesecreto';

const leerTareas = async () => {
  const data = await fs.readFile('tareas.json', 'utf8');
  return JSON.parse(data);
};

const guardarTareas = async (tareas) => {
  await fs.writeFile('tareas.json', JSON.stringify(tareas, null, 2));
};

const leerUsuarios = async () => {
  const data = await fs.readFile('usuarios.json', 'utf8');
  return JSON.parse(data);
};

const guardarUsuarios = async (usuarios) => {
  await fs.writeFile('usuarios.json', JSON.stringify(usuarios, null, 2));
};

const auth = (req, res, next) => {
  const token = req.headers['authorization'];

  if (!token) {
    return res.status(403).json({ mensaje: 'Acceso DENEGADO' });
  }

  try {
    jwt.verify(token, SECRET);
    next();
  } catch {
    res.status(401).json({ mensaje: 'Token inválido' });
  }
};

app.post('/register', async (req, res, next) => {
  try {
    const { usuario, password } = req.body || {};

    if (!usuario || !password) {
      return res.status(400).json({ mensaje: 'Datos incompletos' });
    }

    const usuarios = await leerUsuarios();
    const hash = await bcrypt.hash(password, 10);

    usuarios.push({ usuario, password: hash });
    await guardarUsuarios(usuarios);

    res.status(201).json({ mensaje: 'Empleado registrado' });
  } catch (err) {
    next(err);
  }
});

app.post('/login', async (req, res, next) => {
  try {
    const { usuario, password } = req.body;
    const usuarios = await leerUsuarios();

    const user = usuarios.find(u => u.usuario === usuario);
    if (!user) return res.status(404).json({ mensaje: 'Usuario no existe' });

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ mensaje: 'Contraseña incorrecta' });

    const token = jwt.sign({ usuario }, SECRET, { expiresIn: '1h' });
    res.json({ token });
  } catch (err) {
    next(err);
  }
});


app.get('/tareas', auth, async (req, res, next) => {
  try {
    const tareas = await leerTareas();
    res.json(tareas);
  } catch (err) {
    next(err);
  }
});

app.post('/tareas', auth, async (req, res, next) => {
  try {
    const { titulo, descripcion } = req.body;
    const tareas = await leerTareas();

    const nuevaTarea = {
      id: Date.now(),
      titulo,
      descripcion
    };

    tareas.push(nuevaTarea);
    await guardarTareas(tareas);

    res.status(201).json(nuevaTarea);
  } catch (err) {
    next(err);
  }
});

app.put('/tareas/:id', auth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const tareas = await leerTareas();

    const tarea = tareas.find(t => t.id === id);
    if (!tarea) {
      return res.status(404).json({ mensaje: 'Pedido no encontrado' });
    }

    tarea.titulo = req.body.titulo;
    tarea.descripcion = req.body.descripcion;

    await guardarTareas(tareas);
    res.json(tarea);
  } catch (err) {
    next(err);
  }
});

app.delete('/tareas/:id', auth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    let tareas = await leerTareas();

    tareas = tareas.filter(t => t.id !== id);
    await guardarTareas(tareas);

    res.json({ mensaje: 'Pedido ELIMINADO' });
  } catch (err) {
    next(err);
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Caffeine Clanker: Internal Server Error' });
});

app.listen(3000, () => {
  console.log('Welcome meatbag, Caffeine Clanker: ONLINE');
});


