/* E-Publisher interface language (English / Português do Brasil).
   The app is written in English. This file swaps the text on screen for Portuguese as it appears,
   and puts it back when English is chosen. Article text, titles and the books themselves are never
   translated: only the app's own words. */
(function(){
'use strict';
const KEY='epub.lang';

const PT={
// page and sidebar
'E-Publisher: links to e-ink EPUB':'E-Publisher: links para EPUB e-ink',
'Library':'Biblioteca','Add':'Adicionar','Feeds':'Feeds',
'Subscribe to a blog or Substack and read it here. Pick entries for a magazine or one EPUB.':'Assine um blog ou Substack e leia aqui. Escolha textos para uma revista ou um EPUB.',
'+ Add a feed':'+ Adicionar feed','Refresh all':'Atualizar tudo','Refreshing …':'Atualizando …',
'Library file':'Arquivo da biblioteca',
'Your links and folders are remembered in this browser. Save a copy to keep them safe or move them to another device.':'Seus links e pastas ficam guardados neste navegador. Salve uma cópia para protegê-los ou levá-los para outro aparelho.',
'Save library':'Salvar biblioteca','Load library':'Carregar biblioteca','How it works':'Como funciona','Settings':'Configurações',
'Inbox':'Caixa de entrada','folder':'pasta',
// list
'All reading':'Toda a leitura','Select all':'Selecionar tudo','Fetch selected':'Buscar selecionados','Select none':'Desmarcar tudo',
'Move':'Mover','Remove selected':'Remover selecionados','Search this list':'Buscar nesta lista','Move selected articles to':'Mover artigos selecionados para',
'Move to Inbox':'Mover para a Caixa de entrada','Order in magazine':'Ordem na revista','Move up':'Subir','Move down':'Descer',
'Not fetched':'Não buscado','Fetching':'Buscando','Ready':'Pronto','Problem':'Problema',
'In library':'Na biblioteca','New':'Novo','Save to library':'Salvar na biblioteca','Open ↗':'Abrir ↗','Remove':'Remover','Preview':'Pré-visualizar',
'No entries yet.':'Ainda não há textos.','Refresh feed':'Atualizar feed','Nothing matches that search.':'Nada corresponde a essa busca.','Clear search':'Limpar busca',
'Nothing here yet.':'Ainda não há nada aqui.','Your reading list is empty.':'Sua lista de leitura está vazia.','Paste some links':'Cole alguns links',
'Select latest 10':'Selecionar os 10 mais recentes','Unsubscribe':'Cancelar assinatura','Rename':'Renomear','Delete folder':'Excluir pasta','Select its articles':'Selecionar seus artigos',
'Really unsubscribe? Saved ones stay':'Cancelar mesmo? Os salvos ficam','Really delete? Articles move to Inbox':'Excluir mesmo? Os artigos vão para a Caixa de entrada',
'Folder name':'Nome da pasta','Save':'Salvar','New folder name':'Nome da nova pasta',
'If this page will not load':'Se esta página não carregar','Page source for this link':'Código-fonte deste link',
'Could not fetch this page. If it will not load:':'Não foi possível buscar esta página. Se ela não carregar:',
'Could not fetch this page. If it will not load, use the page source:':'Não foi possível buscar esta página. Se ela não carregar, use o código-fonte:',
'① Open the page ↗':'① Abrir a página ↗','then press the E-Publisher button on it, or':'depois clique no botão do E-Publisher nela, ou',
'Paste its source…':'Colar o código-fonte…','then copy its source (Ctrl/Cmd+U, select all, copy) and':'depois copie o código-fonte (Ctrl/Cmd+U, selecionar tudo, copiar) e',
'② Paste the source here…':'② Colar o código-fonte aqui…',
// add area
'Add something to read.':'Adicione algo para ler.','Feed':'Feed','Files':'Arquivos','Paste source':'Colar código-fonte','Add links':'Adicionar links',
'Save into':'Salvar em','Paste links, one per line':'Cole os links, um por linha','Folder to add into':'Pasta de destino',
'Paste at least one link first.':'Cole pelo menos um link primeiro.','No web addresses found in that text.':'Nenhum endereço da web encontrado nesse texto.',
'Those pages were already in your list.':'Essas páginas já estavam na sua lista.','That address is already in your list.':'Esse endereço já está na sua lista.',
'Added 1 article from pasted source.':'1 artigo adicionado a partir do código colado.','Saved to your library (Inbox)':'Salvo na sua biblioteca (Caixa de entrada)',
// welcome and extension note
'Your first article is in.':'Seu primeiro artigo chegou.','It is already ticked in your list. Press the':'Ele já está marcado na sua lista. Clique no botão',
'Make EPUB':'Criar EPUB','button.':'.',
'Want more? Keep reading and press the E-Publisher button on any other article. Each one is added here.':'Quer mais? Continue lendo e clique no botão do E-Publisher em qualquer outro artigo. Cada um é adicionado aqui.',
'Tick several and choose':'Marque vários e escolha','Magazine':'Revista','to put them in a single book.':'para juntá-los em um só livro.','Got it':'Entendi',
'Browser extension connected: links are read directly, with your own sign-ins, so most pages just work. Use the extension button on any article to save it here.':'Extensão do navegador conectada: os links são lidos diretamente, com os seus logins, então a maioria das páginas funciona. Use o botão da extensão em qualquer artigo para salvá-lo aqui.',
// make an EPUB
'Make an EPUB':'Criar um EPUB','One each':'Um por artigo','Title':'Título','Issue line (optional)':'Linha da edição (opcional)','Edited by (optional)':'Editado por (opcional)',
'Reader':'Leitor','Cover preview. The text is never changed.':'Prévia da capa. O texto nunca é alterado.',
'Cover preview. Greyscale pictures. The text is never changed.':'Prévia da capa. Imagens em tons de cinza. O texto nunca é alterado.',
'Pick an article to see its cover.':'Escolha um artigo para ver a capa.','Tick an article to see its cover.':'Marque um artigo para ver a capa.',
'Covers are switched off.':'As capas estão desligadas.','Preview unavailable.':'Prévia indisponível.',
'Stop':'Parar','Stopping …':'Parando …','Download all as .zip':'Baixar tudo em .zip','Send all to device':'Enviar tudo ao aparelho',
'What to make':'O que criar','A separate EPUB for each selected link':'Um EPUB separado para cada link selecionado','All selected articles in one EPUB':'Todos os artigos selecionados em um só EPUB',
'Winter reading, issue 1':'Leituras de inverno, edição 1','Preview of the book cover':'Prévia da capa do livro','Cover design':'Design da capa',
'Make magazine':'Criar revista','Tick the articles you want, then press the button.':'Marque os artigos que quiser e clique no botão.',
'Classic':'Clássica','Slab':'Bloco','Big letter':'Letra grande','Grid':'Grade','Your own':'Sua imagem','Replace picture':'Trocar imagem','Remove picture':'Remover imagem',
'Your own picture is shown whole, without cropping. A tall 2:3 picture fits best.':'Sua imagem aparece inteira, sem cortes. Uma imagem vertical 2:3 fica melhor.',
'Add a cover':'Adicionar capa','Pick a design or use your own picture':'Escolha um design ou use sua própria imagem',
'Keep pictures':'Manter imagens','Saved inside the book':'Salvas dentro do livro','Tune pictures for e-ink':'Ajustar imagens para e-ink','Greyscale and sized for the screen':'Tons de cinza e tamanho para a tela',
'Hide web-only widgets':'Ocultar elementos só da web','Subscribe, share and like buttons. Article text is never touched.':'Botões de assinar, compartilhar e curtir. O texto do artigo nunca é mexido.',
'Section headings in the contents':'Subtítulos no sumário',
'Making the cover …':'Criando a capa …','Packing the magazine …':'Montando a revista …','Select at least one article first.':'Selecione pelo menos um artigo primeiro.',
'Nothing could be made.':'Nada pôde ser criado.','Stopped.':'Parado.','Zip ready.':'Zip pronto.','None of the selected articles could be loaded.':'Nenhum dos artigos selecionados pôde ser carregado.',
'Download':'Baixar','Send to device':'Enviar ao aparelho','Your cover is ready':'Sua capa está pronta',
'Your cover is ready, but this browser could not keep it for next time':'Sua capa está pronta, mas este navegador não conseguiu guardá-la para a próxima vez',
'That file could not be read as a picture. Try a JPG or PNG.':'Não foi possível ler esse arquivo como imagem. Tente um JPG ou PNG.',
'May be a paid post: only the public part was available.':'Pode ser um post pago: só a parte pública estava disponível.',
'greyscale':'tons de cinza','your image':'sua imagem','your image on every book':'sua imagem em todos os livros','Phone or tablet':'Celular ou tablet','6″ e-reader (Kindle, Kobo)':'Leitor de 6″ (Kindle, Kobo)','colour':'colorido',
// feeds dialog
'Add a feed':'Adicionar feed','Enter a Substack name (for example':'Digite o nome de um Substack (por exemplo',
'), a blog address, or a feed address. Subscribe to keep it in your Feeds list and read it like a reader, or just add a few entries to a folder.':'), o endereço de um blog ou de um feed. Assine para mantê-lo na sua lista de Feeds e ler como num leitor, ou só adicione alguns textos a uma pasta.',
'Load entries':'Carregar textos','Feeds in your OPML file':'Feeds no seu arquivo OPML','Add selected to folder':'Adicionar selecionados à pasta',
'Subscribe to this feed':'Assinar este feed','Keeps every entry in your Feeds list. Refresh it any time.':'Mantém todos os textos na sua lista de Feeds. Atualize quando quiser.',
'name.substack.com or https://blog.example/feed':'nome.substack.com ou https://blog.exemplo/feed','Feed or blog address':'Endereço do feed ou blog','Filter entries':'Filtrar textos','Folder':'Pasta',
'Type an address first.':'Digite um endereço primeiro.','Looking for entries …':'Procurando textos …','Choose at least one entry.':'Escolha pelo menos um texto.','Load a feed first.':'Carregue um feed primeiro.',
'No entries match.':'Nenhum texto corresponde.','Choose a feed…':'Escolha um feed…','No feeds yet. Use “+ Add a feed”.':'Ainda não há feeds. Use “+ Adicionar feed”.',
'That does not look like a valid feed.':'Isso não parece um feed válido.','That address no longer returns a feed.':'Esse endereço não retorna mais um feed.',
'No feed was found at that address. Try the feed address itself, or paste links instead.':'Nenhum feed encontrado nesse endereço. Tente o endereço do próprio feed ou cole os links.',
'Latest 10 entries selected. Choose “Magazine” or “One each” and press the big button.':'Os 10 textos mais recentes foram selecionados. Escolha “Revista” ou “Um por artigo” e clique no botão grande.',
'This is not an E-Publisher library.':'Isto não é uma biblioteca do E-Publisher.',
// paste source dialog
'Paste page source':'Colar código da página','Open the article':'Abra o artigo','in your browser.':'no seu navegador.','Open the page ↗':'Abrir a página ↗',
'Copy its page source:':'Copie o código da página:','press':'pressione','(Mac:':'(Mac:',', in Safari':', no Safari','), then select all (':'), depois selecione tudo (',') and copy (':') e copie (',
'). On a phone, use the helper in “How it works”.':'). No celular, use o ajudante em “Como funciona”.',
'Paste it into the big box below.':'Cole na caixa grande abaixo.','It has to be pasted by you: nothing is fetched, and nothing leaves this device.':'Você mesmo precisa colar: nada é buscado e nada sai deste aparelho.',
'Original address (so links and pictures resolve)':'Endereço original (para links e imagens funcionarem)','Paste the page source here':'Cole o código da página aqui','or':'ou','Add article':'Adicionar artigo',
'Paste here (Ctrl/Cmd+V). It will start with something like <!DOCTYPE html> or <html …':'Cole aqui (Ctrl/Cmd+V). Vai começar com algo como <!DOCTYPE html> ou <html …',
'Use this source':'Usar este código','Paste the page source first.':'Cole o código da página primeiro.',
// settings
'Look':'Aparência','Mint night':'Noite de menta','Mint night, darker':'Noite de menta, mais escuro','High contrast':'Alto contraste','Calm mode':'Modo calmo','No dot patterns on pictures':'Sem padrão de pontos nas imagens',
'Use my sign-ins when reading links':'Usar meus logins ao ler links',
'Extension only. Lets E-Publisher read pages you can already read in this browser, such as your own paid subscriptions.':'Só na extensão. Permite que o E-Publisher leia páginas que você já pode ler neste navegador, como suas assinaturas pagas.',
'Where to take the text from':'De onde tirar o texto','Automatic: feed text when it is the full article, otherwise the web page':'Automático: o texto do feed quando é o artigo completo; senão, a página da web',
'Always the web page':'Sempre a página da web','Always the feed (when there is one)':'Sempre o feed (quando houver)',
'Reading helper for blocked sites (CORS proxy)':'Ajudante de leitura para sites bloqueados (proxy CORS)','None: ask the sites directly':'Nenhum: pedir direto aos sites',
'api.allorigins.win (third party)':'api.allorigins.win (de terceiros)','corsproxy.io (third party)':'corsproxy.io (de terceiros)','My own address…':'Meu próprio endereço…',
'Your proxy address, with':'O endereço do seu proxy, com','where the page address goes':'onde vai o endereço da página',
'A proxy sees every address you load through it. Direct reading is always tried first, and the proxy is used only if that fails. Details are in “How it works”.':'Um proxy vê todos os endereços que você carrega por ele. A leitura direta é sempre tentada primeiro, e o proxy só é usado se ela falhar. Detalhes em “Como funciona”.',
'Language for new items without one':'Idioma para novos itens sem idioma',
// how it works
'Every text stays as it was written.':'Todo texto continua como foi escrito.',
'E-Publisher takes the article exactly as the author published it: no summaries, no rewriting. It only drops page furniture such as menus, scripts and, if you leave that option on, subscribe and share buttons, then lays the text out for small e-ink screens with a neat header (publication, title, subtitle, author, date, source).':'O E-Publisher pega o artigo exatamente como o autor publicou: sem resumos, sem reescrita. Ele só tira os enfeites da página, como menus, scripts e, se você deixar essa opção ligada, botões de assinar e compartilhar. Depois organiza o texto para telas e-ink pequenas, com um cabeçalho limpo (publicação, título, subtítulo, autor, data, fonte).',
'Why some links cannot be read directly':'Por que alguns links não podem ser lidos diretamente',
'A web page is only allowed to read another website when that site says so (this rule is called CORS). Many blogs and Substack pages do not. When a link fails you have four ways forward:':'Uma página da web só pode ler outro site quando esse site permite (essa regra se chama CORS). Muitos blogs e páginas do Substack não permitem. Quando um link falha, você tem quatro caminhos:',
'Browse a feed.':'Navegue por um feed.','Feeds are often readable, and many contain the whole article.':'Os feeds costumam poder ser lidos, e muitos trazem o artigo inteiro.',
'Paste page source.':'Cole o código da página.','Open the article, copy its source or use the helper below, and paste it in. Nothing is fetched.':'Abra o artigo, copie o código-fonte ou use o ajudante abaixo e cole aqui. Nada é buscado.',
'Open files.':'Abra arquivos.','Saved .html pages, feed files (.xml, .rss, .atom) and OPML lists can be dropped in.':'Você pode soltar aqui páginas .html salvas, arquivos de feed (.xml, .rss, .atom) e listas OPML.',
'Use a proxy.':'Use um proxy.','Pick a helper in Settings, or run your own (below). Pictures are fetched the same way.':'Escolha um ajudante nas Configurações ou rode o seu (abaixo). As imagens são buscadas do mesmo jeito.',
'Inside Claude’s preview, outside connections are blocked completely. For fetching links, save this page as a file and open it from your computer.':'Dentro da prévia do Claude, conexões externas são totalmente bloqueadas. Para buscar links, salve esta página como arquivo e abra do seu computador.',
'Helper to copy a page from your browser':'Ajudante para copiar uma página do seu navegador',
'Make a bookmark and paste this as its address. Click it on any article, then choose “Paste page source” here and paste.':'Crie um favorito e cole isto como endereço. Clique nele em qualquer artigo, depois escolha “Colar código da página” aqui e cole.',
'Copy helper':'Copiar ajudante','Copy code':'Copiar código','Copied':'Copiado','Select the text and copy it':'Selecione o texto e copie',
'Run your own private proxy (free Cloudflare Worker)':'Rode seu próprio proxy privado (Cloudflare Worker grátis)','Create a Worker, paste this in, deploy, then use':'Crie um Worker, cole isto, publique e depois use',
'as your proxy address in Settings.':'como endereço do proxy nas Configurações.',
'Reading on the Xteink X3':'Lendo no Xteink X3',
'The X3 has a 3.7-inch greyscale screen at 528 × 792 pixels and a very small memory. The default profile makes small baseline JPEG pictures that fit that width, keeps the layout to simple styles the firmware can follow, and splits nothing into huge files. Copy the .epub files to the SD card (a magazine is one file, one book per article gives you many).':'O X3 tem uma tela de 3,7 polegadas em tons de cinza, de 528 × 792 pixels, e muito pouca memória. O perfil padrão cria imagens JPEG pequenas que cabem nessa largura, usa só estilos simples que o firmware entende e não gera arquivos enormes. Copie os arquivos .epub para o cartão SD (uma revista é um arquivo; um livro por artigo gera vários).',
'Colour and contrast':'Cor e contraste',
'States are shown with symbols and words as well as colour: ✓ Ready, ✕ Problem, … Fetching, ○ Not fetched. Selected items get a ticked box, a tinted row and a number. Each state also has its own border style, so they stay clear without colour. Settings also has a high-contrast look and a calm mode.':'Os estados aparecem com símbolos e palavras, além da cor: ✓ Pronto, ✕ Problema, … Buscando, ○ Não buscado. Os itens selecionados ganham uma caixa marcada, uma linha colorida e um número. Cada estado também tem sua própria borda, então tudo fica claro sem cor. As Configurações também têm um visual de alto contraste e um modo calmo.',
'Close':'Fechar',
// preview
'Loading …':'Carregando …','Could not load this article.':'Não foi possível carregar este artigo.',
'This may be a paid post: only the public part was available.':'Este pode ser um post pago: só a parte pública estava disponível.',
// send to device
'Your reader':'Seu leitor','Kobo or tolino':'Kobo ou tolino','Xteink X3 or X4':'Xteink X3 ou X4','Nook or another reader (cable)':'Nook ou outro leitor (cabo)',
'Outlook (work or school)':'Outlook (trabalho ou escola)','Your email':'Seu e-mail',
'Press the button. The book is saved to your computer and a new email opens with the address filled in.':'Clique no botão. O livro é salvo no seu computador e um novo e-mail abre com o endereço preenchido.',
'Press the button. The books are saved to your computer and a new email opens with the address filled in.':'Clique no botão. Os livros são salvos no seu computador e um novo e-mail abre com o endereço preenchido.',
'Drag the saved file into the email':'Arraste o arquivo salvo para o e-mail','Drag the saved files into the email':'Arraste os arquivos salvos para o e-mail',
'and send. A link cannot attach files for you.':'e envie. Um link não consegue anexar arquivos por você.',
'Easiest: Amazon’s upload page':'Mais fácil: a página de envio da Amazon','Press the button, then sign in to Amazon if asked.':'Clique no botão e entre na Amazon se for pedido.',
'Drag the saved file onto the page and send. It takes EPUB files up to 200 MB.':'Arraste o arquivo salvo para a página e envie. Ela aceita arquivos EPUB de até 200 MB.',
'Or by email (up to 50 MB)':'Ou por e-mail (até 50 MB)',
'Find your Kindle’s address in Amazon under Manage Your Content and Devices, Preferences, Personal Document Settings. Your own email address must be on the approved list there.':'Encontre o endereço do seu Kindle na Amazon em Gerenciar seu conteúdo e dispositivos, Preferências, Configurações de documentos pessoais. Seu próprio e-mail precisa estar na lista aprovada.',
'Your Send to Kindle address':'Seu endereço do Send to Kindle',
'Wireless, any model with a web browser':'Sem fio, qualquer modelo com navegador','On the reader, open its web browser and go to':'No leitor, abra o navegador e acesse',
'. It shows a 4-character key.':'. Ele mostra um código de 4 caracteres.',
'Press the button, type that key on the page, choose the saved file and upload. The download link appears on the reader.':'Clique no botão, digite esse código na página, escolha o arquivo salvo e envie. O link de download aparece no leitor.',
'BookDrop is a free service run by someone else, not by Kobo or E-Publisher. Your file passes through its server. Up to 50 MB per file.':'O BookDrop é um serviço gratuito de terceiros, não da Kobo nem do E-Publisher. Seu arquivo passa pelo servidor dele. Até 50 MB por arquivo.',
'Or through Dropbox or Google Drive':'Ou pelo Dropbox ou Google Drive',
'Some newer Kobo models can sync books from these. If yours shows the option, save the book into the Kobo folder there and sync the reader.':'Alguns modelos novos da Kobo sincronizam livros desses serviços. Se o seu mostrar a opção, salve o livro na pasta Kobo e sincronize o leitor.',
'Direct over Wi-Fi (CrossPoint firmware)':'Direto pelo Wi-Fi (firmware CrossPoint)','On the reader choose':'No leitor, escolha',', then':', depois',
', on the same Wi-Fi as this computer.':', no mesmo Wi-Fi deste computador.',
'Press the button. If it cannot find the reader, type the address shown on its screen.':'Clique no botão. Se ele não encontrar o leitor, digite o endereço que aparece na tela.',
'Reader address':'Endereço do leitor','Send to my Xteink':'Enviar ao meu Xteink','Send the books to my Xteink':'Enviar os livros ao meu Xteink','Open the reader’s page':'Abrir a página do leitor',
'With the original Xteink firmware, copy the file to the SD card or use the Xteink phone app.':'Com o firmware original do Xteink, copie o arquivo para o cartão SD ou use o app de celular do Xteink.',
'Send-to-PocketBook email':'E-mail Send-to-PocketBook',
'On the reader, turn on Send-to-PocketBook in Settings, under accounts and synchronisation. It gives your reader its own email address.':'No leitor, ative o Send-to-PocketBook nas Configurações, em contas e sincronização. Ele dá ao seu leitor um endereço de e-mail próprio.',
'Your reader’s address':'Endereço do seu leitor','BooxDrop over Wi-Fi':'BooxDrop pelo Wi-Fi','Open':'Abra',
'on the reader, on the same Wi-Fi as this computer. It shows an address.':'no leitor, no mesmo Wi-Fi deste computador. Ele mostra um endereço.',
'Type the address below, press the button and drop the saved file on the page.':'Digite o endereço abaixo, clique no botão e solte o arquivo salvo na página.',
'Address shown on the reader':'Endereço mostrado no leitor',
'reMarkable web upload':'Envio pela web do reMarkable','Press the button and sign in if asked.':'Clique no botão e entre na conta se for pedido.',
'Drag the saved file onto My files. It syncs to your tablet. Up to 100 MB.':'Arraste o arquivo salvo para Meus arquivos. Ele sincroniza com seu tablet. Até 100 MB.',
'With a USB cable':'Com um cabo USB','Save the file.':'Salve o arquivo.','Plug the reader into this computer. It appears like a USB stick.':'Conecte o leitor a este computador. Ele aparece como um pen drive.',
'Copy the file onto it, then eject it before unplugging.':'Copie o arquivo para ele e ejete antes de desconectar.',
'Save the book':'Salvar o livro','Save the books':'Salvar os livros',
'Looking for the reader …':'Procurando o leitor …','Type the address shown on the reader.':'Digite o endereço mostrado no leitor.','Type your reader’s email address first.':'Digite o e-mail do seu leitor primeiro.',
'The connection to the reader was lost.':'A conexão com o leitor caiu.','The reader did not accept the file':'O leitor não aceitou o arquivo',
'Sent to your reader':'Enviado ao seu leitor','Saved to your downloads':'Salvo nos seus downloads','Saved to your downloads. Finish in the new tab':'Salvo nos seus downloads. Termine na nova aba',
'Attach:':'Anexar:','My reading':'Minha leitura','cancelled':'cancelado','article':'artigo',
// errors from reading pages
'The site took too long to answer.':'O site demorou demais para responder.','This item has no address and no saved content.':'Este item não tem endereço nem conteúdo salvo.',
'Substack did not give this post’s own address. Open the post, click its title, then save that page.':'O Substack não informou o endereço deste post. Abra o post, clique no título e salve essa página.',
'This is a publication page, not a single post. Use “Browse a feed or blog”.':'Esta é a página de uma publicação, não um post. Use “Navegar por um feed ou blog”.',
'This address is a feed. Use “Browse a feed or blog” to choose entries.':'Este endereço é um feed. Use “Navegar por um feed ou blog” para escolher textos.',
'Tip: press “Refresh feed” to reload this entry’s text from its feed.':'Dica: clique em “Atualizar feed” para recarregar o texto deste item a partir do feed.',
'Page could not be read; the feed text was used.':'Não foi possível ler a página; foi usado o texto do feed.',
'Check the link.':'Confira o link.','It may need a login or block automatic readers.':'Pode exigir login ou bloquear leitores automáticos.','Try “Paste page source”.':'Tente “Colar código da página”.',
'Try again in a minute.':'Tente de novo em um minuto.',
'The page could not be reached (the site may be offline or blocking automatic readers).':'Não foi possível acessar a página (o site pode estar fora do ar ou bloqueando leitores automáticos).',
'Open it in a tab and use the extension button on that page instead.':'Abra em uma aba e use o botão da extensão nessa página.',
'This page cannot be read from here: the site does not allow other web pages to read it, or this view blocks outside connections.':'Esta página não pode ser lida daqui: o site não permite que outras páginas o leiam, ou esta tela bloqueia conexões externas.',
'The proxy did not help either.':'O proxy também não ajudou.','Try “Paste page source”, a feed, or a proxy in Settings.':'Tente “Colar código da página”, um feed ou um proxy nas Configurações.',
'too large':'grande demais',
};

// sentences built from numbers and names
const where=f=>f==='Inbox'?' na Caixa de entrada':' em “'+f+'”';
const plural=(n,one,many)=>n+' '+(+n===1?one:many);
const PAT=[
[/^(\d+) selected\. Magazine order follows the list order \(use ↑ ↓\)\.$/,(m,n)=>plural(n,'selecionado','selecionados')+'. A ordem da revista segue a ordem da lista (use ↑ ↓).'],
[/^(\d+) selected\.$/,(m,n)=>plural(n,'selecionado','selecionados')+'.'],
[/^Make (\d+) EPUBs$/,(m,n)=>'Criar '+n+' EPUBs'],
[/^Added (\d+) \(skipped (\d+) (?:already in your list|duplicates)\)\.$/,(m,a,d)=>plural(a,'adicionado','adicionados')+' ('+d+' já estavam na lista).'],
[/^Added (\d+)\.$/,(m,a)=>plural(a,'adicionado','adicionados')+'.'],
[/^(\d+) links? · (\d+) selected$/,(m,a,b)=>plural(a,'link','links')+' · '+plural(b,'selecionado','selecionados')],
[/^(\d+) min$/,(m,n)=>n+' min'],
[/^(\d+) pictures?$/,(m,n)=>plural(n,'imagem','imagens')],
[/^(\d+) pictures? could not be saved$/,(m,n)=>+n===1?'1 imagem não pôde ser salva':n+' imagens não puderam ser salvas'],
[/^“(.+)”: (\d+) pictures? could not be saved\.$/,(m,t,n)=>'“'+t+'”: '+(+n===1?'1 imagem não pôde ser salva.':n+' imagens não puderam ser salvas.')],
[/^“(.+)” may be a paid post: only the public part was available\.$/,(m,t)=>'“'+t+'” pode ser um post pago: só a parte pública estava disponível.'],
[/^(\d+) articles$/,(m,n)=>n+' artigos'],
[/^first of (\d+) selected$/,(m,n)=>'primeiro de '+n+' selecionados'],
[/^Reading (\d+) of (\d+): ([\s\S]*) …$/,(m,a,b,t)=>'Lendo '+a+' de '+b+': '+(t==='article'?'artigo':t)+' …'],
[/^Done\. (\d+) EPUBs? ready below\.$/,(m,n)=>'Pronto. '+(+n===1?'1 EPUB pronto abaixo.':n+' EPUBs prontos abaixo.')],
[/^Could not make “(.+)”: ([\s\S]*)$/,(m,t,e)=>'Não foi possível criar “'+t+'”: '+tr(e)],
[/^Skipped “(.+)”: ([\s\S]*)$/,(m,t,e)=>'“'+t+'” foi ignorado: '+tr(e)],
[/^Something went wrong: ([\s\S]*)$/,(m,e)=>'Algo deu errado: '+tr(e)],
[/^Not saved: ([\s\S]*)$/,(m,e)=>'Não salvo: '+tr(e)],
[/^(\d+) (links?|articles?) added to (.+)$/,(m,n,w,f)=>plural(n,w[0]==='l'?'link adicionado':'artigo adicionado',w[0]==='l'?'links adicionados':'artigos adicionados')+where(f)],
[/^“(.+)” added to (.+)$/,(m,t,f)=>'“'+t+'” adicionado'+where(f)],
[/^(\d+) pages? sent from your browser$/,(m,n)=>+n===1?'1 página enviada do seu navegador':n+' páginas enviadas do seu navegador'],
[/^(\d+) new entr(?:y|ies)(?: \((\d+) feeds? could not be reached\))?$/,(m,n,b)=>plural(n,'texto novo','textos novos')+(b?' ('+plural(b,'feed não respondeu','feeds não responderam')+')':'')],
[/^(\d+) new entr(?:y|ies) in “(.+)”$/,(m,n,t)=>plural(n,'texto novo','textos novos')+' em “'+t+'”'],
[/^No new entries in “(.+)”\. Text refreshed\.$/,(m,t)=>'Nenhum texto novo em “'+t+'”. Texto atualizado.'],
[/^Subscribed to “(.+)”\. (\d+) entr(?:y|ies) in your Feeds list$/,(m,t,n)=>'Assinatura de “'+t+'” feita. '+plural(n,'texto','textos')+' na sua lista de Feeds'],
[/^“(.+)” updated\. (\d+) entr(?:y|ies) in your Feeds list$/,(m,t,n)=>'“'+t+'” atualizado. '+plural(n,'texto','textos')+' na sua lista de Feeds'],
[/^(\d+) feeds found in (.+)\. Pick one below\.$/,(m,n,f)=>n+' feeds encontrados em '+f+'. Escolha um abaixo.'],
[/^“(.+)” is ready$/,(m,t)=>'“'+t+'” está pronto'],
[/^That source could not be read: ([\s\S]*)$/,(m,e)=>'Não foi possível ler esse código: '+tr(e)],
[/^Pasting the source for: ([\s\S]*)$/,(m,t)=>'Colando o código de: '+t],
[/^(\d+) books$/,(m,n)=>n+' livros'],
[/^Sending (\d+) of (\d+) …$/,(m,a,b)=>'Enviando '+a+' de '+b+' …'],
[/^(\d+) books sent to your reader$/,(m,n)=>n+' livros enviados ao seu leitor'],
[/^(\d+) sent\. ([\s\S]*)$/,(m,n,e)=>plural(n,'enviado','enviados')+'. '+tr(e)],
[/^No reader answered at (.+)\. Check it is in File Transfer mode on the same Wi-Fi, or type the address shown on its screen\.$/,(m,h)=>'Nenhum leitor respondeu em '+h+'. Confira se ele está no modo File Transfer, no mesmo Wi-Fi, ou digite o endereço que aparece na tela.'],
[/^“(.+)” is already on the reader\.$/,(m,t)=>'“'+t+'” já está no leitor.'],
[/^The reader did not accept the file([\s\S]*)$/,(m,r)=>'O leitor não aceitou o arquivo'+r],
[/^(Save the books?) and (write the email|open (.+))$/,(m,s,w,o)=>tr(s)+(o?' e abrir '+o:' e escrever o e-mail')],
[/^Move to (.+)$/,(m,f)=>'Mover para '+tr(f)],
[/^Select (.+)$/,(m,t)=>'Selecionar '+t],
[/^The page was not found \(error (\d+)\)\.$/,(m,s)=>'A página não foi encontrada (erro '+s+').'],
[/^The site refused access \(error (\d+)\)\.$/,(m,s)=>'O site recusou o acesso (erro '+s+').'],
[/^The site asked us to slow down \(error 429\)\.$/,()=>'O site pediu para irmos mais devagar (erro 429).'],
[/^The site answered with an error \((\d+)\)\.$/,(m,s)=>'O site respondeu com um erro ('+s+').'],
[/^My reading · (.+)$/,(m,d)=>'Minha leitura · '+d],
];

let lang='en';
const done=new WeakMap(); // node -> {en, out}: the English text and what we last wrote

function tr1(s){
  if(Object.prototype.hasOwnProperty.call(PT,s))return PT[s];
  for(const [re,f] of PAT){const m=s.match(re);if(m)return f(...m)}
  return null;
}
// translate one piece of text, keeping its surrounding spaces
function tr(s){
  const m=String(s).match(/^(\s*)([\s\S]*?)(\s*)$/);const key=m[2].replace(/\s+/g,' ');
  if(!key||!/[A-Za-z]/.test(key))return s;
  let v=tr1(key);
  if(v==null){const p=key.match(/^([✓✕✦♥○] )([\s\S]+)$/);if(p){const r=tr1(p[2])??joined(p[2]);if(r!=null)v=p[1]+r}}
  if(v==null)v=joined(key);
  return v==null?s:m[1]+v+m[3];
}
// longer messages are made of whole sentences, or parts joined by " · "
function joined(key){
  for(const sep of [' · ',' ']){
    const parts=sep===' '?key.split(/(?<=[.!?)])\s+(?=[A-Z“(])/):key.split(sep);
    if(parts.length<2)continue;
    let any=false;const out=parts.map(p=>{const r=tr1(p);if(r!=null){any=true;return r}return p});
    if(any)return out.join(sep);
  }
  return null;
}

// text the app shows from articles: never translated
const KEEP='#reader,.rt,.rs,.nm,#tPrev,#sendWhat,.frow b,.frow .d,script,style,textarea,[data-notr],#langMenu';
const SAFE_IN_KEEP=new Set(['Loading …','Could not load this article.']);
const ATTRS=['placeholder','title','aria-label'];

function doText(n){
  const cur=n.nodeValue;const rec=done.get(n);
  const en=rec&&cur===rec.out?rec.en:cur;
  const p=n.parentElement;
  let out=en;
  if(lang==='pt'&&!(p&&p.closest(KEEP)&&!SAFE_IN_KEEP.has(en.trim())))out=tr(en);
  done.set(n,{en,out});
  if(out!==cur)n.nodeValue=out;
}
function doAttrs(el){
  if(el.closest&&el.closest('[data-notr],#langMenu'))return;
  let rec=done.get(el);if(!rec){rec={};done.set(el,rec)}
  for(const a of ATTRS){
    if(!el.hasAttribute(a))continue;
    const cur=el.getAttribute(a);const r=rec[a];
    const en=r&&cur===r.out?r.en:cur;
    const out=lang==='pt'?tr(en):en;rec[a]={en,out};
    if(out!==cur)el.setAttribute(a,out);
  }
}
function walk(root){
  if(root.nodeType===3){doText(root);return}
  if(root.nodeType!==1)return;
  doAttrs(root);
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
  let n;while((n=w.nextNode())){if(n.nodeType===3)doText(n);else doAttrs(n)}
}
function apply(){
  document.documentElement.lang=lang==='pt'?'pt-BR':'en';
  walk(document.body);
  const t=document.querySelector('title');if(t&&t.firstChild)doText(t.firstChild);
  paintMenu();
}
const mo=new MutationObserver(list=>{
  for(const r of list){
    if(r.type==='characterData')doText(r.target);
    else if(r.type==='attributes')doAttrs(r.target);
    else r.addedNodes.forEach(walk);
  }
});

/* flag menu */
const FLAGS={
  en:'<svg viewBox="0 0 60 30" width="24" height="12" aria-hidden="true"><clipPath id="fgb"><path d="M0 0v30h60V0z"/></clipPath><clipPath id="fgb2"><path d="M30 15h30v15zv15H0zH0V0zV0h30z"/></clipPath><g clip-path="url(#fgb)"><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30m0-30L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30m0-30L0 30" clip-path="url(#fgb2)" stroke="#C8102E" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#C8102E" stroke-width="6"/></g></svg>',
  pt:'<svg viewBox="0 0 70 49" width="24" height="17" aria-hidden="true"><rect width="70" height="49" fill="#009c3b"/><path d="M35 4 66 24.5 35 45 4 24.5z" fill="#ffdf00"/><circle cx="35" cy="24.5" r="11" fill="#002776"/><path d="M24.3 22.2c7-1.6 15.3-.6 21.5 3.6l-.6 2c-6-4-13.6-5-20.6-3.6z" fill="#fff"/></svg>'
};
const NAMES={en:'English',pt:'Português (Brasil)'};
let menu;
function buildMenu(){
  menu=document.createElement('div');menu.id='langMenu';menu.className='langm';
  menu.innerHTML='<button type="button" class="langb" aria-haspopup="true" aria-expanded="false"></button>'+
    '<ul class="langl" role="menu" hidden>'+Object.keys(NAMES).map(k=>'<li role="none"><button type="button" role="menuitemradio" data-lang="'+k+'">'+FLAGS[k]+'<span>'+NAMES[k]+'</span></button></li>').join('')+'</ul>';
  document.body.appendChild(menu);
  const btn=menu.querySelector('.langb'),list=menu.querySelector('.langl');
  const open=v=>{list.hidden=!v;btn.setAttribute('aria-expanded',String(v));if(v)(list.querySelector('[aria-checked=true]')||list.querySelector('button')).focus()};
  btn.onclick=()=>open(list.hidden);
  list.onclick=e=>{const b=e.target.closest('[data-lang]');if(!b)return;setLang(b.dataset.lang);open(false);btn.focus()};
  menu.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!list.hidden){open(false);btn.focus()}
    if((e.key==='ArrowDown'||e.key==='ArrowUp')&&!list.hidden){const bs=[...list.querySelectorAll('button')];const i=bs.indexOf(document.activeElement);bs[(i+(e.key==='ArrowDown'?1:bs.length-1))%bs.length].focus();e.preventDefault()}
  });
  document.addEventListener('click',e=>{if(!menu.contains(e.target))open(false)});
}
function paintMenu(){
  if(!menu)return;
  const b=menu.querySelector('.langb');
  b.innerHTML=FLAGS[lang]+'<span>'+(lang==='pt'?'PT':'EN')+'</span><span class="caret" aria-hidden="true">▾</span>';
  b.setAttribute('aria-label',lang==='pt'?'Idioma: Português (Brasil)':'Language: English');
  menu.querySelectorAll('[data-lang]').forEach(x=>x.setAttribute('aria-checked',String(x.dataset.lang===lang)));
}
function setLang(l){
  lang=l==='pt'?'pt':'en';
  try{localStorage.setItem(KEY,lang)}catch(e){}
  try{if(window.chrome&&chrome.storage&&chrome.storage.local)chrome.storage.local.set({lang})}catch(e){}
  apply();
}

// for text the app sends outside the page (email subject and body)
window.epT=s=>lang==='pt'?tr(s):s;

function start(){
  let l=null;try{l=localStorage.getItem(KEY)}catch(e){}
  lang=l||((navigator.language||'').toLowerCase().startsWith('pt')?'pt':'en');
  buildMenu();apply();
  mo.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  try{if(window.chrome&&chrome.storage&&chrome.storage.local)chrome.storage.local.set({lang})}catch(e){}
}
if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();
