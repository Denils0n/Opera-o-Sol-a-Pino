# Documentação de Arquitetura e Narrativa — CTF "Ciência Delas"

## 1. Visão Geral e Narrativa (Lore)

* **Nome da Operação:** Operação Sol a Pino

* **Tema:** Ciência Delas (Homenagem às mulheres cientistas e pioneiras brasileiras)

* **Localização:** Estação Experimental Jurema (região da Caatinga, Nordeste do Brasil)

* **Sistemas Críticos (IAs):**

  * **B.E.R.T.H.A.** *(Bio-Regulação e Estabilização Térmica de Habitat Automatizada)*: IA local responsável pela climatização, suporte à vida e controle físico da estação. Homenagem à bióloga e ativista **Bertha Lutz**.

  * **E.N.E.D.I.N.A.** *(Estação Nodal de Engenharia, Dados e Integração Nacional Aeroespacial)*: IA orbital responsável pela telemetria e comunicação via satélite. Homenagem à engenheira **Enedina Alves Marques**, primeira engenheira negra do Brasil.

### O Incidente

Uma chuva inesperada de micrometeoroides atingiu a órbita baixa, danificando o transponder principal do satélite **E.N.E.D.I.N.A.** A perda momentânea de telemetria foi interpretada pela IA local **B.E.R.T.H.A.** como uma falha crítica de contenção, acionando automaticamente o protocolo de *lockdown* de emergência e selando a **Estação Experimental Jurema**.

A **Dra. Aline Maia** ficou presa no interior da estação. Com o sistema de refrigeração operando em modo de economia mínima sob o sol da Caatinga, o tempo é crítico. Os participantes (equipes de resposta) comunicam-se com a Dra. Aline via rádio de emergência e precisam recuperar **3 Chaves Mestras** pertencentes aos membros do conselho técnico para anular o *lockdown* manualmente.

## 2. Regras de Engajamento e Restrições Técnicas

* **Proibição de DDoS e Brute Force Automatizado:** Devido aos danos no transponder de E.N.E.D.I.N.A., o link de comunicação com a estação está extremamente instável. Varreduras agressivas de diretórios, ataques de negação de serviço (DDoS) ou força bruta automatizada (ex: Hydra, Gobuster com wordlists extensas) sobrecarregarão o canal e derrubarão a conexão.

* **Diretriz de Design para Orquestração:** Todos os desafios devem ser solucionáveis por **enumeração manual, análise de código/metadados, OSINT, criptografia ou exploração pontual**, sem depender de tentativa e erro automatizada.

## 3. Cenário 1: Infraestrutura Central do Satélite (Caminho A Global)

Este cenário representa a abordagem clássica de *Boot2Root* (Pentest) aplicada ao servidor de telemetria do satélite E.N.E.D.I.N.A. Ele serve como o **Caminho A** para obtenção das chaves.

### Fluxo de Ataque

1. **Superfície Inicial (`WEB Site`):** Portal web de telemetria e monitoramento do satélite.

2. **Vetores de Entrada (Foothold):**

   * *Falha na Aplicação Web:* Vulnerabilidade explorável que permite execução remota de comandos (RCE) ou upload malicioso, resultando em **Shell Reverso**.

   * *Serviços Mal Configurados:* Portas ou serviços auxiliares expostos sem autenticação adequada (ex: FTP, SMB ou painel administrativo).

   * *CVEs Conhecidas:* Componentes ou serviços desatualizados com exploração pública documentada.

3. **Acesso Inicial:** Obtenção de shell no servidor com usuário de baixo privilégio (ex: `www-data` ou `enedina`).

4. **Escalação de Privilégios (`Acesso Root`):**

   * *Binários SUID:* Executáveis personalizados com bit SUID configurado incorretamente.

   * *Rotinas Programadas (Cron):* Scripts executados periodicamente pelo `root` com permissões de escrita para usuários comuns.

   * *Scripts com Permissão Elevada (`sudo`):* Utilitários administrativos liberados via `sudoers` sem senha (ex: `/opt/scripts/telemetria_sonia.sh`).

5. **Objetivo Final:** Acesso ao **Banco de Dados do Sistema** (`quorum_emergencia`), onde estão armazenados os registros das chaves dos membros do conselho.

## 4. Cenário 2: Chave 1 — Dr. Cristiano Lima

* **Perfil:** Pesquisador sênior desconfiado de tecnologias modernas e entusiasta de quebra-cabeças matemáticos.

### Caminhos de Resolução

* **Caminho A (Infraestrutura):** Extração direta da Chave 1 no banco de dados após comprometer o servidor do satélite.

* **Caminho B (Web / Criptografia Fraca):**

  * *Lore:* Por não confiar nas soluções comerciais, o Dr. Cristiano desenvolveu seu próprio portal web utilizando ferramentas de geração de código por IA ("site *vibe codado*"), sem ter conhecimento técnico em segurança.

  * *Fluxo:* `Site próprio` $\rightarrow$ `Identificação de credenciais padrão (admin/admin)` $\rightarrow$ `Acesso ao painel` $\rightarrow$ `Extração do hash MD5 da senha/chave` $\rightarrow$ `Quebra via Rainbow Table` $\rightarrow$ **Chave 1**.

* **Caminho C (Lógica / Conversão Hexadecimal):**

  * *Lore:* Fascinado por enigmas, o Dr. Cristiano protegia sua chave favorita com uma charada numérica baseada em *Hexspeak*.

  * *Enigma:*

    > *"Na base dezesseis mora a minha proteção, onde os números dançam e viram expressão. Some quatro bilhões e duzentos e sete milhões, com quinhentos e noventa e quatro mil, duzentos e trinta e oito, sem ilusões. Converta o resultado para a base onde o F é o rei, e uma lâmina quente na xícara revelará a minha lei."*

  * *Resolução:* $4.207.000.000 + 594.238 = 4.207.594.238_{10} = \text{FACACAFE}_{16}$ $\rightarrow$ **Chave 1** (`FACACAFE`).

  * *Nota de Implementação (Anti-IA):* Para evitar resolução imediata por cópia de texto em LLMs, os dois valores decimais podem ser separados e inseridos como metadados/IDs dentro de arquivos do ambiente, deixando apenas o poema de instrução na descrição.

## 5. Cenário 3: Chave 2 — Dra. Ana Julia

* **Perfil:** Cientista apaixonada por jogos digitais e obcecada pelos enigmas criptográficos do grupo **Cicada 3301**.

### Caminhos de Resolução

* **Caminho A (Infraestrutura):** Extração direta da Chave 2 no banco de dados após comprometer o servidor do satélite.

* **Caminho B (OSINT / Vazamento de Dados):**

  * *Lore:* Fanática por jogos, a Dra. Ana Julia baixou títulos piratas em seu computador pessoal e foi infectada por um *infostealer*. Atacantes roubaram suas credenciais e publicaram o vazamento em um fórum underground.

  * *Fluxo:* `Busca no fórum de vazamentos` $\rightarrow$ `Credenciais do quadro pessoal (Trello)` $\rightarrow$ `Acesso às anotações pessoais` $\rightarrow$ `Decodificação de string em Base64` $\rightarrow$ **Chave 2**.

* **Caminho C (Esteganografia / Cicada 3301):**

  * *Lore:* A Dra. Ana Julia costumava pregar peças nos colegas ocultando mensagens em capturas de tela de jogos. Os mesmos hackers que invadiram seu PC descobriram esse hábito e, para zombar dela, vazaram no fórum um print de seu jogo favorito contendo sua chave mestra escondida nos pixels.

  * *Fluxo:* `Download do print vazado no fórum` $\rightarrow$ `Inspeção de metadados EXIF (dica da senha: cicada3301)` $\rightarrow$ `Extração via Steghide` $\rightarrow$ **Chave 2**.

## 6. Cenário 4: Chave 3 — Dra. Tayane Alves

* **Perfil:** Arquiteta principal do sistema de comunicação do satélite E.N.E.D.I.N.A., atualmente desaparecida após tentar negociar o acesso ao sistema.

### Caminhos de Resolução

* **Caminho A (Infraestrutura):** Extração direta da Chave 3 no banco de dados após comprometer o servidor do satélite.

* **Caminho B (OSINT / Engenharia Social):**

  * *Lore:* Antes de desaparecer, a Dra. Tayane estava negociando a venda da Chave 3 através de suas redes sociais.

  * *Fluxo:* `Análise do perfil público no Instagram` $\rightarrow$ `Identificação de usuário/senha anotados no fundo de uma foto (OSINT visual)` $\rightarrow$ `Login na conta e leitura das DMs` $\rightarrow$ `Rastreamento do canal combinado para envio` $\rightarrow$ **Chave 3**.

* **Caminho C (DevSecOps / Histórico Git):**

  * *Lore:* Como criadora do software de telemetria de E.N.E.D.I.N.A., a Dra. Tayane mantinha um repositório público no GitHub/Gitea com bibliotecas abertas. Durante os testes, subiu acidentalmente seu arquivo `.env` local. Ela apagou o arquivo em seguida, mas esqueceu que o histórico de commits preserva os dados.

  * *Fluxo:* `Localização do repositório público do SDK de telemetria` $\rightarrow$ `Clone e inspeção do histórico (git log -p)` $\rightarrow$ `Leitura do arquivo .env removido no commit anterior` $\rightarrow$ **Chave 3**.

## 7. Matriz de Resumo para Orquestração

| Alvo / Ativo | Caminho A (Infra/Servidor) | Caminho B (Falha Humana/OSINT) | Caminho C (Técnico/Especializado) | 
| ----- | ----- | ----- | ----- | 
| **Chave 1 (Dr. Cristiano)** | Web Exploit $\rightarrow$ Root $\rightarrow$ DB | Site *Vibe Codado* (`admin/admin` + MD5) | Charada Matemática $\rightarrow$ Hex  | 
| **Chave 2 (Dra. Ana Julia)** | Web Exploit $\rightarrow$ Root $\rightarrow$ DB | Vazamento em Fórum $\rightarrow$ Trello $\rightarrow$ Base64 | Print de Jogo $\rightarrow$ Esteganografia (`steghide`) | 
| **Chave 3 (Dra. Tayane)** | Web Exploit $\rightarrow$ Root $\rightarrow$ DB | Instagram (Senha na foto) $\rightarrow$ DMs | Repositório Git $\rightarrow$ Histórico de Commits (`.env`) | 
