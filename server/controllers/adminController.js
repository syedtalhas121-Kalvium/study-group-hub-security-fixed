const prisma=require('../lib/prisma');
const doSomething=async(req,res)=>{try{const users=await prisma.user.findMany({select:{id:true,email:true,name:true,role:true,createdAt:true}});res.json({success:true,message:'Admin data export successful',data:users});}catch{res.status(500).json({success:false,error:'Internal error'});}};
module.exports={doSomething};
