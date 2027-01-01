import json
S={'a':"""The big brown dog jumped over a wooden bridge before breakfast.
My mother bought five fresh papayas from the market this morning.
Who moved the blue shoes from under the table?
Please keep your voice warm, clear and easy to follow.
You always knew the moon would rise above the open field.
Father found a very funny photograph of the whole family.
We should all go home now, because the rain is coming soon.
Peter paid for both boxes of paper, but nobody brought them.
She sells sea shells and seven cheap wrist watches by the shore.
Record your own voice and use it anywhere you want.
Is the road free? No, there is a huge hold up at the roundabout.
A baby monkey poured warm milk on my pillow.
Every evening, Eve eats green beans with cream cheese.
How now, brown cow? Out and about around the house.
Boys enjoy noisy toys, and they never put them away.
Thirty three thousand thoughtful people thanked them both.
The judge chose a large orange chair for the stage.
Aha! I saw the car park far across the calm water.
Look at that good book, it took a full year to cook up.
Joe drove slowly home, all alone, over the old stone road.
Bob bumped my arm, so I dropped a pan, a pump and a map.
Vivian loves leaving very early on holiday evenings.
Lagos will tell you when to leave, so listen before you go.
Welcome back to the show, my name is Amaka and I am so happy you came.
Buy one, get one free! Only this week, only in our shop.
Zebras zigzag through the busy zoo while lazy lions doze.
Whispering winds went west when we were waiting for Wendy.
Ooh, you two should do it too, if you want to improve.
Mama made more yam and palm oil soup for my uncle.
He thinks she sings with ease, but we feel she needs three weeks.""",
'e':"""Mi mamá compró pan y mantequilla en el mercado esta mañana.
¿Quién movió los zapatos azules debajo de la mesa?
Buenos días, bienvenidos a nuestro programa de hoy.
El perro grande saltó por encima del puente viejo.
Vamos a la playa con toda la familia el sábado.
Tu voz es única, úsala en todas partes.
Pepe puso un poco de pimienta en la sopa.
Hoy llueve mucho y nadie quiere salir de casa.""",
'f':"""Bonjour tout le monde, je suis très heureuse de vous parler.
Ma mère a acheté du pain et du beurre au marché ce matin.
Où est la voiture bleue de votre frère ?
Il pleut beaucoup aujourd'hui, nous restons à la maison.
Une bonne voix peut raconter une belle histoire.
Peux-tu ouvrir la fenêtre, s'il te plaît ?
Papa boit du vin avec un vieux monsieur.
Vous pouvez utiliser votre propre voix partout.""",
'h':"""मेरी माँ आज सुबह बाज़ार से पाँच आम लाई।
आप कैसे हैं? मैं बहुत खुश हूँ।
अपनी आवाज़ रिकॉर्ड कीजिए और कहीं भी इस्तेमाल कीजिए।
बारिश आने वाली है, इसलिए घर चलो।
मेरा भाई बहुत अच्छा गाना गाता है।
पापा ने पुराना पंखा ठीक कर दिया।
यह सड़क बहुत लंबी और सुंदर है।
क्या आप मुझे पानी दे सकते हैं?""",
'i':"""Mia mamma ha comprato il pane e il burro al mercato.
Buongiorno a tutti, benvenuti al nostro programma.
Dove sono le scarpe blu che erano sotto il tavolo?
Oggi piove molto e nessuno vuole uscire di casa.
La tua voce è unica, usala dappertutto.
Il cane grande è saltato sopra il vecchio ponte.
Papà beve un buon vino con un amico.
Andiamo al mare con tutta la famiglia.""",
'p':"""Minha mãe comprou pão e manteiga no mercado hoje.
Bom dia a todos, sejam bem-vindos ao nosso programa.
Onde estão os sapatos azuis que estavam na mesa?
Hoje chove muito e ninguém quer sair de casa.
A sua voz é única, use em qualquer lugar.
O cachorro grande pulou por cima da ponte velha.
Papai bebe um bom vinho com um velho amigo.
Vamos para a praia com toda a família."""}
json.dump({a:b.split('\n') for a,b in S.items()},open('sent.json','w'))
