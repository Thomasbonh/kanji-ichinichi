// [crochets] : mot ciblé. Le reste de la phrase est en kana pour limiter la charge.
const sentences=`一|りんごが[一つ]あります。|りんごがひとつあります。|Il y a une pomme.
二|ねこが[二ひき]います。|ねこがにひきいます。|Il y a deux chats.
三|[三にん]でいきます。|さんにんでいきます。|Nous y allons à trois.
四|[四じ]にあいます。|よじにあいます。|Nous nous retrouvons à quatre heures.
五|[五ふん]まちます。|ごふんまちます。|J’attends cinq minutes.
六|[六じ]におきます。|ろくじにおきます。|Je me lève à six heures.
七|[七じ]にたべます。|しちじにたべます。|Je mange à sept heures.
八|[八じ]にいきます。|はちじにいきます。|J’y vais à huit heures.
九|[九じ]にかえります。|くじにかえります。|Je rentre à neuf heures.
十|りんごが[十こ]あります。|りんごがじゅっこあります。|Il y a dix pommes.
百|これは[百えん]です。|これはひゃくえんです。|Cela coûte cent yens.
千|[千えん]あります。|せんえんあります。|J’ai mille yens.
万|これは[一万えん]です。|これはいちまんえんです。|Cela coûte dix mille yens.
円|これはひゃく[円]です。|これはひゃくえんです。|Cela coûte cent yens.
日|[日ようび]はやすみです。|にちようびはやすみです。|Le dimanche est un jour de repos.
月|[月]がきれいです。|つきがきれいです。|La lune est belle.
火|[火]をけします。|ひをけします。|J’éteins le feu.
水|[水]をのみます。|みずをのみます。|Je bois de l’eau.
木|[木]があります。|きがあります。|Il y a un arbre.
金|お[金]がありません。|おかねがありません。|Je n’ai pas d’argent.
土|[土]をさわります。|つちをさわります。|Je touche la terre.
年|[来年]、にほんへいきます。|らいねん、にほんへいきます。|L’année prochaine, je vais au Japon.
時|いま、さん[時]です。|いま、さんじです。|Il est trois heures maintenant.
分|ご[分]まってください。|ごふんまってください。|Attends cinq minutes, s’il te plaît.
半|いま、さんじ[半]です。|いま、さんじはんです。|Il est trois heures et demie.
今|[今]、いそがしいです。|いま、いそがしいです。|Je suis occupé maintenant.
毎|[毎朝]、パンをたべます。|まいあさ、パンをたべます。|Je mange du pain chaque matin.
週|[来週]、いきます。|らいしゅう、いきます。|J’y vais la semaine prochaine.
間|[時間]がありません。|じかんがありません。|Je n’ai pas le temps.
午|[午後]にあいましょう。|ごごにあいましょう。|Retrouvons-nous cet après-midi.
前|いえの[前]にいます。|いえのまえにいます。|Je suis devant la maison.
後|ねこは[後ろ]にいます。|ねこはうしろにいます。|Le chat est derrière.
人|あの[人]はだれですか。|あのひとはだれですか。|Qui est cette personne ?
男|[男の子]がいます。|おとこのこがいます。|Il y a un garçon.
女|[女の子]がいます。|おんなのこがいます。|Il y a une fille.
子|[子ども]があそんでいます。|こどもがあそんでいます。|Un enfant joue.
父|[父]はうちにいます。|ちちはうちにいます。|Mon père est à la maison.
母|[母]はせんせいです。|はははせんせいです。|Ma mère est professeure.
友|[友だち]とあいます。|ともだちとあいます。|Je retrouve un ami.
名|お[名前]はなんですか。|おなまえはなんですか。|Comment t’appelles-tu ?
目|[目]がいたいです。|めがいたいです。|J’ai mal aux yeux.
耳|[耳]がいたいです。|みみがいたいです。|J’ai mal aux oreilles.
口|[口]をあけてください。|くちをあけてください。|Ouvre la bouche, s’il te plaît.
手|[手]をあらいます。|てをあらいます。|Je me lave les mains.
足|[足]がいたいです。|あしがいたいです。|J’ai mal au pied.
力|[力]があります。|ちからがあります。|J’ai de la force.
山|[山]にのぼります。|やまにのぼります。|Je gravis une montagne.
川|[川]でおよぎます。|かわでおよぎます。|Je nage dans la rivière.
田|[田んぼ]があります。|たんぼがあります。|Il y a une rizière.
天|いい[天気]ですね。|いいてんきですね。|Il fait beau, n’est-ce pas ?
気|[元気]ですか。|げんきですか。|Comment vas-tu ?
雨|[雨]がふっています。|あめがふっています。|Il pleut.
花|[花]をかいます。|はなをかいます。|J’achète des fleurs.
空|[空]があおいです。|そらがあおいです。|Le ciel est bleu.
上|つくえの[上]にあります。|つくえのうえにあります。|C’est sur la table.
下|ねこはつくえの[下]にいます。|ねこはつくえのしたにいます。|Le chat est sous la table.
中|はこの[中]にあります。|はこのなかにあります。|C’est dans la boîte.
外|[外]はさむいです。|そとはさむいです。|Il fait froid dehors.
左|[左]にまがります。|ひだりにまがります。|Je tourne à gauche.
右|[右]にまがります。|みぎにまがります。|Je tourne à droite.
北|[北]へいきます。|きたへいきます。|Je vais vers le nord.
南|[南]へいきます。|みなみへいきます。|Je vais vers le sud.
東|[東]へいきます。|ひがしへいきます。|Je vais vers l’est.
西|[西]へいきます。|にしへいきます。|Je vais vers l’ouest.
大|[大きい]いえです。|おおきいいえです。|C’est une grande maison.
小|[小さい]ねこです。|ちいさいねこです。|C’est un petit chat.
高|このかばんは[高い]です。|このかばんはたかいです。|Ce sac est cher.
安|このパンは[安い]です。|このパンはやすいです。|Ce pain est bon marché.
新|[新しい]くつです。|あたらしいくつです。|Ce sont des chaussures neuves.
古|[古い]いえです。|ふるいいえです。|C’est une vieille maison.
長|このえんぴつは[長い]です。|このえんぴつはながいです。|Ce crayon est long.
多|ひとが[多い]です。|ひとがおおいです。|Il y a beaucoup de monde.
少|[少し]まってください。|すこしまってください。|Attends un peu, s’il te plaît.
白|[白い]ねこです。|しろいねこです。|C’est un chat blanc.
本|[本]をよみます。|ほんをよみます。|Je lis un livre.
学|わたしは[学生]です。|わたしはがくせいです。|Je suis étudiant.
校|[学校]へいきます。|がっこうへいきます。|Je vais à l’école.
生|あのひとは[先生]です。|あのひとはせんせいです。|Cette personne est professeur.
先|[先月]、にほんへいきました。|せんげつ、にほんへいきました。|Le mois dernier, je suis allé au Japon.
何|これは[何]ですか。|これはなんですか。|Qu’est-ce que c’est ?
語|[日本語]をべんきょうします。|にほんごをべんきょうします。|J’étudie le japonais.
話|ともだちと[話します]。|ともだちとはなします。|Je parle avec un ami.
読|ほんを[読みます]。|ほんをよみます。|Je lis un livre.
書|なまえを[書きます]。|なまえをかきます。|J’écris mon nom.
聞|おんがくを[聞きます]。|おんがくをききます。|J’écoute de la musique.
見|テレビを[見ます]。|テレビをみます。|Je regarde la télévision.
行|がっこうへ[行きます]。|がっこうへいきます。|Je vais à l’école.
来|あした、[来ます]。|あした、きます。|Je viens demain.
帰|うちへ[帰ります]。|うちへかえります。|Je rentre à la maison.
食|パンを[食べます]。|パンをたべます。|Je mange du pain.
飲|みずを[飲みます]。|みずをのみます。|Je bois de l’eau.
買|パンを[買います]。|パンをかいます。|J’achète du pain.
出|うちを[出ます]。|うちをでます。|Je sors de la maison.
入|へやに[入ります]。|へやにはいります。|J’entre dans la pièce.
休|きょうは[休みます]。|きょうはやすみます。|Aujourd’hui, je me repose.
立|ここに[立って]ください。|ここにたってください。|Mets-toi debout ici, s’il te plaît.
会|ともだちに[会います]。|ともだちにあいます。|Je retrouve un ami.
社|[会社]へいきます。|かいしゃへいきます。|Je vais au travail.
店|あの[店]はやすいです。|あのみせはやすいです。|Ce magasin est bon marché.
駅|[駅]はどこですか。|えきはどこですか。|Où est la gare ?
道|この[道]をいきます。|このみちをいきます。|Je prends ce chemin.
車|[車]でいきます。|くるまでいきます。|J’y vais en voiture.
電|[電車]にのります。|でんしゃにのります。|Je prends le train.
国|あなたの[国]はどこですか。|あなたのくにはどこですか。|De quel pays viens-tu ?
魚|[魚]をたべます。|さかなをたべます。|Je mange du poisson.`.split('\n');
const contexts=Object.fromEntries(sentences.map(line=>{const [char,text,kana,fr]=line.split('|');return [char,{text,kana,fr}];}));
