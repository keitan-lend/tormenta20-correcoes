# Tormenta20 — Correções de Regras

**Deixe o Foundry cuidar das regras. Concentre-se na aventura!**

Um conjunto de correções e melhorias para o sistema Tormenta20 no Foundry VTT, desenvolvido para aproximar suas automações das regras apresentadas nos livros.

O módulo corrige comportamentos relacionados a magias, poderes, combate, condições, efeitos, equipamentos, criação de personagens e muito mais. Também oferece ferramentas para criação de conteúdo próprio e configuração de regras opcionais.

**Você decide o que usar:** cada correção possui sua própria configuração e pode ser ativada ou desativada individualmente.

---

## ⚙️ Requisitos

- **Foundry VTT:** versão 14.
- **Sistema Tormenta20:** versão 1.6.7.
- **libWrapper:** dependência necessária para aplicar as correções. O Foundry pode instalá-la automaticamente durante a instalação do módulo.

> **Atenção:** este módulo foi desenvolvido para Foundry VTT v14 e não funciona na v13. Faça backup dos seus mundos antes de migrar: abrir um mundo na v14 converte seus dados, e essa conversão não pode ser desfeita simplesmente voltando à versão anterior.

---

## 📦 Instalação

### Pelo Foundry VTT (recomendado)

1. Abra o Foundry VTT.
2. Acesse **Módulos de Complemento → Instalar Módulo**.
3. Cole o endereço abaixo no campo **URL do Manifesto**:

   `https://github.com/keitan-lend/tormenta20-correcoes/releases/latest/download/module.json`

4. Clique em **Instalar**.
5. Entre no mundo de Tormenta20 e ative **Tormenta20 — Correções de Regras** na configuração de módulos.

As atualizações podem ser instaladas pelo próprio Foundry.

### Instalação manual

1. Acesse a página de [Releases](https://github.com/keitan-lend/tormenta20-correcoes/releases).
2. Baixe o arquivo `module.zip` da versão desejada.
3. Extraia o conteúdo na pasta `Data/modules/tormenta20-correcoes`.
4. Reinicie o Foundry VTT.
5. Ative o módulo nas configurações do mundo.

---

## 🛠️ O que o módulo corrige?

São **94 correções documentadas**, cobrindo diferentes partes do sistema. Algumas das principais áreas são:

### ⚔️ Combate e dano

- Acúmulo de bônus conforme as regras do livro.
- Defesa e limites de acessórios equipados.
- Investida, flanqueamento, cobertura e outras situações de combate.
- Dano mágico e mundano, resistência a dano e criaturas incorpóreas.
- Dano não letal, dano à metade e imunidade a acertos críticos.
- Críticos de armas naturais.
- Ataques realizados por poderes e itens que não são armas.
- Chance de falha em ataques e efeitos de invisibilidade.
- Tamanho de armas e criaturas.
- Aplicação de bônus de óleos de armas.

### ✨ Magias, poderes e pontos de mana

- Conferência do custo real de PM e limite de gasto por utilização.
- Reduções de custo de PM que não se acumulam indevidamente.
- Aprimoramentos de magia, incluindo requisitos e limites de círculo.
- Aprimoramentos de custo zero e interação com Truques.
- Magias concedidas por poderes.
- Escolhas de magias, perícias e atributos durante a evolução.
- Magias sustentadas e pagamento de PM a cada turno.
- Catalisadores, esotéricos e encantos com ativação parcial.
- Engenhocas do Inventor.
- Cargas arcanas e marciais do Magimarcialista.

### 🧙 Personagens, classes e evolução

- Assistentes para criação de personagens e subida de nível.
- Habilidades de classe ao subir de nível.
- Proficiência em armas e armaduras.
- Atributos dinâmicos de raças.
- Bônus de atributo aplicados corretamente aos PV e PM.
- CD de personagem e CD individual de habilidades de NPC.
- Classes do Guia de NPCs.
- Distinções, admissão e poderes.
- Melhorias, materiais e limites de equipamentos.

### 🩸 Condições, efeitos e habilidades

- Aplicação de condições pelo nome.
- Condições que pioram quando repetidas.
- Duração de condições e efeitos.
- Testes de resistência acionados pelo chat.
- Confuso, Sobrecarregado e Sangrando.
- Imunidades a condições concedidas por efeitos.
- Efeitos antigos de compêndios, incluindo Bestiário, Suplementos de Arton e NPCs importados.
- Efeitos que utilizam atributos considerando o valor final.
- Efeitos de uso aplicados somente aos itens escolhidos.
- Expiração de efeitos de tokens sem vínculo.

### 🎒 Itens, fabricação e recompensas

- Itens e dados de compêndios.
- Alimentação e pratos especiais.
- Preparação de poções e escrita de pergaminhos.
- Melhorias e materiais de equipamentos.
- Tesouros e tabelas de recompensas.
- XP por ND e cartão de recompensas do combate.
- Convocações adicionadas à cena.

### 🌍 Outras regras e automações

- Descanso calculado conforme as regras do livro.
- Doenças, exposição, testes diários e cura.
- Luz do dia nas cenas.
- Visão pelos sentidos da ficha.
- Macros de itens na barra de atalhos.
- Poderes que reagem ao dano.
- Regras específicas de Guerra Artoniana, como Sede de Batalha.

A lista completa e atualizada pode ser consultada nas configurações do módulo e no código do projeto.

---

## 🎛️ Controle individual das correções

Uma das principais características do módulo é que você não precisa aceitar todas as alterações de uma vez.

Acesse:

**Configurações → Configurar Módulos → Tormenta20 — Correções de Regras**

Cada correção aparece como uma opção independente. Você pode ativar ou desativar apenas aquilo que deseja utilizar na sua campanha.

As configurações são compartilhadas pelo mundo e ficam sob controle do Mestre.

Algumas correções exigem recarregar o mundo para que a alteração entre em vigor.

### Correções já implementadas pelo sistema

Quando o módulo identifica que a versão instalada do Tormenta20 já resolve determinado comportamento, a opção correspondente aparece identificada como **resolvida pelo sistema** e permanece desativada.

Isso evita aplicar duas vezes uma correção que já faz parte do próprio sistema.

---

## 📖 Regras opcionais de Heróis de Arton

O módulo também oferece uma janela própria para configurar regras opcionais apresentadas em *Heróis de Arton*.

Acesse:

**Configurações → Configurar Módulos → Tormenta20 — Correções de Regras → Regras opcionais**

Entre as opções disponíveis estão:

- **Atributos:** métodos de geração e distribuição, incluindo Clássica, Épica, Valkaria, Khalmyr, Nimb, Pontos Variados e rolagem personalizada.
- **Raças e devoções abertas.**
- **Complicações e idades.**
- **Objetivos heroicos e papéis no grupo.**
- **Acertos críticos e ataques mirados.**
- **Falhas críticas e falhas no primeiro ataque.**
- **Regras alternativas de morte e ferimentos.**
- **Desafiando a Morte e Desafiando o Cruel.**
- **Mais armas ágeis, RD combinada e cobertura leve.**
- **Culinária, exploração, domínios e batalhas em massa.**

As regras opcionais começam desativadas. O Mestre escolhe quais deseja utilizar.

> Algumas opções, como Objetivos Heroicos, Papéis no Grupo, Culinária, Exploração de Masmorras, Domínios e Batalhas em Massa, dependem da integração com o módulo **Painéis do Mestre**.

---

## 🧩 Criador: conteúdo próprio e outros compêndios

O módulo também possui recursos para ampliar o conteúdo disponível nos assistentes de criação e evolução.

### Buscar em todos os compêndios

Nas configurações, habilite:

**Criador: buscar em todos os compêndios**

Com essa opção, o módulo passa a considerar, além do conteúdo do sistema e dos compêndios previstos, itens de outros módulos e do próprio mundo.

Isso permite utilizar conteúdo adicional e criações próprias durante a criação de personagens, subida de nível e seleção de distinções.

### Conteúdo repetido entre módulos

Quando o mesmo conteúdo existe em mais de um compêndio, o módulo permite escolher qual versão deve ser utilizada.

Você pode selecionar a origem de cada item individualmente ou aplicar uma escolha em lote.

As escolhas ficam salvas no mundo e podem ser revistas em:

**Configurações → Configurar Módulos → Tormenta20 — Correções de Regras → Conteúdo repetido entre módulos**

### Criando classes, origens e divindades

O módulo permite cadastrar informações próprias para que o Criador reconheça conteúdos personalizados.

Para começar:

1. Abra um item em um compêndio destravado.
2. Clique no botão **Criador** no cabeçalho do item.
3. Escolha ou configure as informações correspondentes.
4. Organize as habilidades, poderes, perícias e demais opções.
5. Salve o cadastro.

Para classes, o cadastro permite configurar informações de perícias, proficiências, magias e habilidades por nível.

Para origens, permite organizar perícias, poderes, benefícios e itens.

Para divindades, permite cadastrar informações como energia, arma preferida, devotos, obrigações e poderes concedidos.

O conteúdo pode ser utilizado pelos assistentes do módulo, permitindo incorporar material próprio à campanha.

---

## 🤝 Compatibilidade com o T20 Hayd GMTools

Com os dois módulos ativos, o mestre recebe a lista das opções do GMTools que conflitam com este módulo (automação de itens, assistente de criação, regras de combate, culinária, entre outras) e decide se quer desligá-las. Em **Configurar opções → Tormenta20 — Correções → Compatibilidade com o T20 Hayd GMTools** dá para escolher entre perguntar, desligar automaticamente ou não mexer.

As opções desligadas continuam assim mesmo que este módulo seja desativado. Para voltar a usá-las, religue nas configurações do GMTools.

## 🐛 Problemas e sugestões

Encontrou algum comportamento incorreto ou tem uma sugestão?

Abra uma [Issue no GitHub](https://github.com/keitan-lend/tormenta20-correcoes/issues).

Ao relatar um problema, informe:

- Versão do Foundry VTT.
- Versão do sistema Tormenta20.
- Qual correção estava ativada.
- O que aconteceu e o que deveria ter acontecido.

Essas informações ajudam a identificar a origem do problema e reproduzir o comportamento.

---

## 📜 Créditos e licença

Este projeto é um fork do módulo de correções de regras originalmente publicado por [Lucas Terra](https://github.com/LucasTerrau), com desenvolvimento e manutenção neste repositório.

Projeto independente de fãs, sem vínculo com a Jambô Editora ou com os autores do sistema Tormenta20 para Foundry VTT.

Tormenta20 é uma marca e propriedade da Jambô Editora. Este pacote não distribui textos ou ilustrações dos livros: contém código, números de regras e referências. Para jogar, utilize seus próprios livros.

O código deste projeto é distribuído sob a licença **MIT**. Consulte o arquivo [LICENSE](LICENSE) para mais informações.

---

**Que as regras funcionem como deveriam — e que a próxima aventura seja memorável!**