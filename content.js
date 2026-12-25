// 网站内容。id 与 GitHub 仓库名一致，repo 为 false 的项目只使用本地展示资料。
const base = 'https://le3334515-tech.github.io/';
const github = 'https://github.com/le3334515-tech/';
const portfolio = [
 {id:'starhop-expedition',name:'星跃远征 · 玄阙同征',type:'游戏',tag:'T-Rex 杯 · 三项获奖',img:'starhop-play',alt:'星跃远征多人合作实战',extra:'starhop',tech:['Canvas 2D','TypeScript','多人联机'],desc:'一场可以喊上朋友一起闯的像素远征。',text:'我用 AI 编程工具独立开发了这款 2D 横版动作游戏，把平台跳跃、随机强化和首领战串成一趟冒险。单人可以摸清敌人的攻击节奏，联机时则要和队友一起应对同一张地图里的变化。',demo:true,proof:'trex'},
 {id:'lingyu-bridge-bayhack',name:'灵语桥',type:'AI 应用',tag:'BayHack · 健康医疗第 3 名入选',img:'lingyu',extra:'lingyu-cards',alt:'灵语桥单人共读与双人共读入口',tech:['TypeScript','语音识别','双人互动'],desc:'从一段语音开始，两个人轮流翻开各自的心事。',text:'我把语音识别、情绪理解和双人翻牌结合在一起。两个人可以各自说出感受，再一起翻开「落子、听潮、寻根、结灯」四张画牌，看看自己听见的和对方想表达的差在哪里。',demo:'lingyu-bridge',proof:'bayhack'},
 {id:'qiaohang',name:'桥航智检',type:'工程',tag:'发明专利 · 实质审查阶段',img:'drone-outdoor.jpg',zoom:'drone-field',alt:'桥航智检无人机在灰色地砖上的整机实拍',tech:['RRT*','点云配准','SLAM'],desc:'让巡检无人机能在下一次任务里找到同一处疑点。',text:'我负责无人机决策层，研究桥梁初次巡检的航线规划，以及发现疑点后的定点复拍。工作包括整理点云、用 ICP 对齐数据，在离线环境里用 RRT* 规划避障路径。',proof:'patent',moreProof:['route','cloud'],repo:false},
 {id:'open-elbow-exoskeleton',name:'外骨骼机器人',type:'工程',img:'exoskeleton-lab.jpg',alt:'实验室里的外骨骼机器人、测试支架与控制箱',tag:'挑战杯 · 广东省铜奖',tech:['STM32F407','Python','CAD'],desc:'从关节机构的受力分析，到控制系统的台架调试。',text:'在「智愈方舟」项目中，我参与上肢康复外骨骼机器人的机械结构分析与控制系统开发。图中是实验室里的外骨骼设备。我的模块化单肘外骨骼开源仓库还收录了装配模型、控制固件和台架工具。',proof:'challenge',repoLabel:'单肘外骨骼源码'},
 {id:'xuyu-chuanxin',name:'续语传心',type:'AI 应用',tag:'Qoder 高校创造力大赛 · 参与奖',img:'xuyu',alt:'续语传心双语沟通平台首页',tech:['TypeScript','AI 续写','语音合成'],desc:'为说话不便的人，补全一句话，再把它念出来。',text:'我以开源 SecondVoice 为基础，独立开发中英双语沟通版本。输入关键词后，用户可以从 AI 续写的表达里选择、修改，再交给语音合成朗读，随时打断重说。项目获 Qoder 高校创造力大赛参与奖。',demo:true},
 {id:'baja-car',name:'逸行车队 · 无人巴哈赛车',type:'工程',img:'baja',extra:'baja-plan',tag:'巴哈大赛 · 工程创新奖',alt:'巴哈赛车的机械结构与电机位置',tech:['STM32','CAN','车辆控制'],desc:'从控制板到整车，跟着一条信号检查每个环节。',text:'我参与 STM32 嵌入式开发、车辆控制与通信系统调试。通过板端记录和 CAN 报文核对指令与反馈，也检查通信中断时控制器的响应。我随逸行车队获得中国汽车工程学会巴哈大赛桐乡站工程创新奖。',repo:false,proof:'baja'},
 {id:'vangogh-solo',name:'拯救梵高 · 单人版',type:'游戏',proof:'top-player',tag:'抖音「头号玩家」· 创意与灵感奖提名',img:'vangogh-solo',alt:'游戏中的画廊和四幅作品',tech:['Three.js','3D 冒险'],desc:'走进画框，在四幕冒险中修复画作。',text:'我和吴杰涛一起把四幅画做成了四幕冒险。玩家从画廊走进麦田和星空，一边探索，一边动手修复画作。《拯救梵高》单人版获抖音「头号玩家」创意与灵感奖提名。',demo:true},
 {id:'vangogh-duo',name:'拯救梵高 · 双人版',type:'游戏',img:'vangogh-duo',alt:'拯救梵高麦田关卡实机画面',tech:['Three.js','同屏双人'],desc:'一个人送风，另一个人借风穿过麦田。',text:'在同一台设备上通过左右分屏看到彼此的处境。两名玩家分别移动和互动，一边观察同伴需要什么，一边为对方创造前进的机会。',demo:true},
 {id:'-shiyu',name:'食愈',type:'AI 应用',tag:'深圳黑客松 · 三等奖',img:'shiyu',alt:'食愈的八款食物主题皮肤',tech:['微信小程序','图像识别'],desc:'给一餐拍张照，记下盘子里有什么。',text:'我独立开发并上线了这款微信小程序。它从照片识别食物，估算热量和营养构成，生成饮食记录及个性化建议。食愈获得深圳黑客松三等奖。用户还可以生成专属的食物主题皮肤。'},
 {id:'xixing-mizong',name:'西行 · 迷踪',type:'游戏',img:'xixing-mizong',alt:'西行迷踪国风游戏开场',tech:['Three.js','3D 追逃'],desc:'金铃改变攻守关系，一场水墨山林中的非对称追逃。',text:'追逐者要在山路间预判走位，躲避者则可以借助地形拉开距离。拿到金铃后，原本的逃跑路线也可能变成反攻的捷径。',demo:true},
 {id:'sky-shatter',name:'苍穹碎章 · 藤壳庭园',type:'游戏',img:'sky-shatter',alt:'苍穹碎章像素云海场景素材',tech:['像素平台跳跃','关卡编辑器'],desc:'在云海之上跳跃，也可以亲手编排下一关。',text:'把关卡工坊直接放进像素平台游戏。玩家能在游玩和编辑之间切换，试着改变平台间距，设计自己的跳跃路线。',demo:true},
 {id:'fujia-dazi',name:'副驾搭子',type:'应用',img:'fujia-dazi',alt:'副驾搭子沿海公路背景',tech:['JavaScript','互动电台'],desc:'为旅程准备的声音盲盒和双结局故事。',text:'以一段公路旅程为线索，把电台、鸣笛后的情绪安抚、可以选择结局的故事和停车补给放到一起。',demo:true},
 {id:'starhop-interestcard',name:'星跃远征 · 兴趣卡',type:'游戏',img:'starhop-interestcard',alt:'竖屏兴趣卡的像素城堡背景',tech:['HTML','竖屏交互'],desc:'把横版冒险收进一张手机竖屏兴趣卡。',text:'为抖音兴趣卡整理的轻量版本。城堡的纵深、角色的落点和手机竖屏可见空间一起决定了这一版的构图。',demo:true},
 {id:'lingyu-bridge',name:'灵语桥 · 桃花共读',type:'AI 应用',img:'lingyu-cards',alt:'灵语桥落子、听潮、寻根、结灯四张画牌',tech:['HTML','共读交互'],desc:'灵语桥的网页体验与新手引导。',text:'用一轮翻牌带领新用户熟悉共读流程。网页端以四幅画面引出四个交流步骤，既可以先独自体验，也可以邀请另一半参与。',demo:true,proof:'bayhack'},
 {id:'le3334515-tech.github.io',name:'我的交互作品集',type:'应用',img:'@scene-1',alt:'月下远征主题场景',tech:['JavaScript','Canvas','响应式设计'],desc:'把项目、实物和每一张证书串在一起。',text:'月下的旅人、深圳湾的夕阳、云海中的群山，代表我喜欢的三种风景。这一页用原生网页技术编写，星光和流星由 Canvas 实时绘制，三幅背景由 AI 辅助创作。'},
 {id:'xuyu-voice',name:'续语传心 · 语音版',type:'AI 应用',img:'xuyu-demo',alt:'续语传心的语音朗读界面',tech:['Next.js','语音合成'],desc:'让文字跟上交谈节奏，随时停下，改一句再说。',text:'这是续语传心的 Next.js 工程，包含输入、声音选择和朗读控制界面，也整理了线上版本、宣传片工程和验收资料。',demo:'https://xuyu-voice-ss4l4jfsras.qoder.zone/'}
];
const honors = [
 {id:'craic',type:'竞赛',year:'2026.07',name:'中国机器人及人工智能大赛',award:'全国总决赛一等奖',note:'第二十八届 · 机器人应用赛（智能驾驶）',body:'我与陈家辉、吴杰涛组成深圳职业技术大学代表队，参加机器人应用赛智能驾驶项目，获全国总决赛一等奖。',ref:'CRAIC2026-NF-V3REFP'},
 {id:'trex',type:'竞赛',year:'2026.12',name:'首届 T-Rex 杯校园游戏创新大赛',award:'两项一等奖 · 一项二等奖',note:'星跃远征 · 玄阙同征',body:'《星跃远征·玄阙同征》获休闲之星奖一等奖、游戏设计奖一等奖和游戏技术奖二等奖。照片中左上、右上、下方依次为这三张证书。',second:'trophy',project:'starhop-expedition'},
 {id:'top-player',type:'竞赛',year:'',name:'抖音「头号玩家」',award:'创意与灵感奖提名',note:'《拯救梵高》单人版 · 全国仅 100 人入围线下赛',body:'我与吴杰涛合作的《拯救梵高》单人版获「创意与灵感奖」提名。我是全国 100 名线下赛入围者之一。',ref:'提名作品署名 · 李逸枫、吴杰涛',project:'vangogh-solo',img:'top-player.png',download:'创意与灵感奖-拯救梵高单人版-李逸枫.png',proofLabel:'查看提名原图',alts:['创意与灵感奖提名作品名单，第三项为《拯救梵高单人版》，署名李逸枫、吴杰涛']},
 {id:'baja',type:'竞赛',year:'2026',name:'中国汽车工程学会巴哈大赛',award:'工程创新奖',note:'桐乡站 · 深圳职业技术大学逸行车队',body:'我参与无人巴哈赛车的 STM32 嵌入式开发、车辆控制和通信调试，随深圳职业技术大学逸行车队获桐乡站工程创新奖。图为车队获奖证书。',project:'baja-car'},
 {id:'patent',type:'专利',year:'2026.12.04',name:'桥梁巡检无人机高精度定位',award:'发明专利申请 · 已进入实审',note:'桥航智检 · 申请号 202611749422.8',body:'一种基于桥梁结构语义约束的无人机多源融合 SLAM 高精度定位方法、系统、无人机及介质。申请人为深圳职业技术大学，我是共同发明人之一。2026 年 11 月 6 日受理，12 月 4 日公布并进入实质审查阶段。',ref:'申请号 202611749422.8',project:'qiaohang',docs:['patent','published','exam'],captions:['11.06 受理','12.04 公布','12.04 实审'],alts:['专利申请受理通知书','发明专利申请公布通知书','发明专利申请进入实质审查阶段通知书']},
 {id:'route',type:'专利',year:'',name:'一种基于桥梁三维模型的无人机航线智能规划系统',award:'专利技术交底书',note:'桥航智检 · 交底书发明人署名第二位',body:'航迹经过一座桥，能否看清每一处梁底？这份方案借助三维模型安排无人机的观测位置与拍摄方向，找出被遮挡的区域，为疑似病害安排复拍。',ref:'深圳职业技术大学 · 技术交底书首页',project:'qiaohang'},
 {id:'cloud',type:'专利',year:'',name:'一种桥梁巡检点云与结构底图自动匹配融合处理系统',award:'专利技术交底书',note:'桥航智检 · 交底书发明人署名第四位',body:'相邻桥跨的外形很相似，扫描到的梁底可能对应图纸上的多个位置。这份方案研究如何核对桥跨与构件编号，让巡检点云能与结构底图上相应的位置关联。',ref:'深圳职业技术大学 · 技术交底书首页',project:'qiaohang'},
 {id:'challenge',type:'竞赛',year:'2026.08',name:'第十五届「挑战杯」广东大学生创业计划竞赛',award:'省级铜奖',note:'智愈方舟 · 上肢偏瘫康复外骨骼机器人',body:'我参与了「智愈方舟」上肢偏瘫康复外骨骼机器人的机械结构分析与控制系统开发，与团队共同获得广东省铜奖。',project:'open-elbow-exoskeleton'},
 {id:'bayhack',type:'竞赛',year:'2026.12',name:'大湾区黑客松 · BayHack',award:'健康医疗第 3 名 · 入选',note:'灵语桥 · C8 · 成绩截图',body:'C8「灵语桥」获得 116 张观众票，综合成绩为 69.78 分，以健康医疗类别第 3 名入选。',ref:'BayHack 2026 · C8 完整成绩截图',project:'lingyu-bridge-bayhack'},
 {id:'shuwei',type:'竞赛',year:'2026.07',name:'第十一届数维杯大学生数学建模挑战赛',award:'本科生组三等奖',note:'春季赛 · 深圳职业技术大学',body:'我与吴杰涛、陈俊桦组队参加 2026 年春季赛，获本科生组三等奖，指导教师为李博文。',ref:'队伍编号 SHUWEI2600751'},
 {id:'modeling',type:'竞赛',year:'2026.12',name:'全国大学生数学建模竞赛广东赛区',award:'本科组三等奖',note:'广东省大学生数学建模竞赛 · A 题《药材的烘干问题》',body:'我与吴杰涛、陈俊桦共同完成 A 题《药材的烘干问题》，获广东省大学生数学建模竞赛暨全国大学生数学建模竞赛广东赛区本科组三等奖。',ref:'证书编号 2604015416'},
 {id:'scholarship',type:'学业',year:'2026.05',name:'深圳职业技术大学学校奖学金',award:'二等奖学金',note:'2025–2026 学年第一学期',body:'2025–2026 学年第一学期获深圳职业技术大学二等奖学金，证书于 2026 年 5 月颁发。'}
];

