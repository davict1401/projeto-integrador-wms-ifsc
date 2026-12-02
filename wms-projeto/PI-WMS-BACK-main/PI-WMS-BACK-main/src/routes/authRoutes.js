import express from 'express';
import { PrismaClient } from '@prisma/client';
import nodemailer from 'nodemailer'; 
import bcrypt from 'bcrypt';

const router = express.Router();
const prisma = new PrismaClient();

// Caixa de testes do Mailtrap
const transporter = nodemailer.createTransport({
  host: "sandbox.smtp.mailtrap.io",
  port: 2525,
  auth: {
    user: "c396b4e3b2629b", 
    pass: "a3a49a3b7799ed"   
  }
});

// ROTA DE CADASTRO
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const userExists = await prisma.user.findUnique({ where: { email } });
    if (userExists) return res.status(400).json({ error: "E-mail já cadastrado." });

    // Criptografa a senha antes de criar o usuário
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await prisma.user.create({ 
      data: { 
        name, 
        email, 
        password: hashedPassword 
      } 
    });

    res.status(201).json({ message: "Usuário criado com sucesso!", user: newUser });
  } catch (error) {
    res.status(500).json({ error: "Erro ao criar usuário." });
  }
});

// ROTA DE LOGIN
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    // Se o usuário existir, compara a senha digitada com a hash salva no banco
    if (user) {

    if (user.active === false) {
      return res.status(401).json({ error: "Esta conta está desativada." });
    }
      
    const isPasswordValid = await bcrypt.compare(password, user.password);

      if (isPasswordValid) {
        return res.status(200).json({ 
          message: "Login autorizado!", 
          user: { 
            id: user.id,
            name: user.name, 
            email: user.email,
            role: user.role,
            avatar: user.avatar
          } 
        });
      }
    }

    // Se o e-mail não existir ou a senha não for válida
    res.status(401).json({ error: "E-mail ou senha incorretos." });

  } catch (error) {
    res.status(500).json({ error: "Erro ao fazer login." });
  }
});

// ROTA DE ESQUECI A SENHA
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  
  const mensagemNeutra = "Se o e-mail digitado estiver cadastrado em nosso sistema, você receberá um código de recuperação em instantes.";

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      return res.status(200).json({ message: mensagemNeutra });
    }

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetCodeExpires = new Date(Date.now() + 30 * 1000); // Expira em 30 segundos

    await prisma.user.update({
      where: { email },
      data: { resetCode, resetCodeExpires }
    });

    await transporter.sendMail({
      from: '"WMS IFSC - Sistema" <sistema@wmsifsc.local>',
      to: email,
      subject: "Recuperação de Senha - WMS IFSC",
      text: `Olá! Seu código de recuperação é: ${resetCode}. Ele expira em 30 segundos.`
    });

    return res.status(200).json({ message: mensagemNeutra });
  } catch (error) {
    console.error("Erro no Mailtrap ou Banco de Dados:", error);
    return res.status(500).json({ error: "Erro ao processar a solicitação." });
  }
});

// ROTA DE REDEFINIR SENHA
router.put('/reset-password', async (req, res) => {
  const { email, code, newPassword } = req.body;
  try {
    const user = await prisma.user.findUnique({ where: { email } });
    
    if (!user) {
      return res.status(400).json({ error: "Código de recuperação inválido ou expirado." });
    }
    
    if (String(user.resetCode).trim() !== String(code).trim()) {
      return res.status(400).json({ error: "Código de recuperação inválido." });
    }
    
    if (user.resetCodeExpires < new Date()) {
      return res.status(400).json({ error: "O código expirou." });
    }

    // Criptografa a nova senha antes de salvar
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { email },
      data: { 
        password: hashedNewPassword, 
        resetCode: null, 
        resetCodeExpires: null 
      }
    });

    return res.status(200).json({ message: "Senha redefinida com sucesso." });
  } catch (error) {
    return res.status(500).json({ error: "Erro ao redefinir a senha." });
  }
});

export default router;