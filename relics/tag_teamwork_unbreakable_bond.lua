-- Tag Teamwork 1.2: deterministic four-seat effects; no network or save mutation.
local function install()
 if not (Duel.GetPlayersCount and Duel.GetCardFromCardID and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 local active = {}
 for p=0,1 do
  local g = Duel.GetFieldGroup(p, LOCATION_DECK|LOCATION_HAND|LOCATION_EXTRA, 0)
  for c in g:Iter() do active[c:GetCardID()] = true end
 end
 local seats, teams = {}, {}
 local count = {{0,0},{0,0}}
 local ended = false
 for id=2,4096 do
  local c = Duel.GetCardFromCardID(id)
  if not c then ended=true break end
  local p = c:GetOwner()
  if (p==0 or p==1) and c:IsLocation(LOCATION_DECK|LOCATION_EXTRA|LOCATION_HAND) then
   local seat = active[id] and 0 or 1
   seats[id], teams[id] = seat,p
   count[p+1][seat+1] = count[p+1][seat+1]+1
  end
 end
 -- Unknown engine layout or empty deck: fail closed rather than guessing.
 if not ended or count[1][1]==0 or count[1][2]==0 or count[2][1]==0 or count[2][2]==0 then return end
 local function material_summon(c)
  return c:IsSummonType(SUMMON_TYPE_TRIBUTE) or c:IsSummonType(SUMMON_TYPE_FUSION)
   or c:IsSummonType(SUMMON_TYPE_RITUAL) or c:IsSummonType(SUMMON_TYPE_SYNCHRO)
   or c:IsSummonType(SUMMON_TYPE_XYZ) or c:IsSummonType(SUMMON_TYPE_LINK)
 end
 __tag_teamwork_v12_installed=__tag_teamwork_v12_installed or {}
 local installed=__tag_teamwork_v12_installed
 local function partner_material(c,tp)
  if c:GetControler()~=tp or c:GetSummonPlayer()~=tp or not c:IsFaceup() or not material_summon(c) then return false end
  local mg=c:GetMaterial() if not mg then return false end
  local seat=seat_of(tp)
  for mc in mg:Iter() do local id=mc:GetCardID() if teams[id]==tp and seats[id]==1-seat and mc:IsMonster() then return true end end
  return false
 end
 local flag=0x74616731
 local strength=true and not installed.strength
 local helping=true and not installed.helping
 if strength then installed.strength=true end
 if helping then installed.helping=true end
 local used_turn=-1
 if strength or helping then
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_SUMMON_SUCCESS)
  e:SetOperation(function(e,tp,eg)
   for c in eg:Iter() do
    if partner_material(c,0) then
     if strength and c:GetFlagEffect(flag)==0 then
      local x=Effect.CreateEffect(c) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(EFFECT_UPDATE_ATTACK) x:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_UNCOPYABLE) x:SetValue(500) x:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY) c:RegisterEffect(x) c:RegisterFlagEffect(flag,RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY,0,1) Relic.Flash()
     end
     if helping and used_turn~=Duel.GetTurnCount() and Duel.IsPlayerCanDraw(0,1) then used_turn=Duel.GetTurnCount() Relic.Flash() Duel.Draw(0,1,REASON_EFFECT) end
    end
   end
  end) Duel.RegisterEffect(e,0) local sp=e:Clone() sp:SetCode(EVENT_SPSUMMON_SUCCESS) Duel.RegisterEffect(sp,0)
 end
 local summon_flag=0x74616732
 if not installed.tracker then
  installed.tracker=true
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_SUMMON_SUCCESS)
  e:SetOperation(function(e,tp,eg) for c in eg:Iter() do if c:IsControler(0) and c:GetSummonPlayer()==0 and c:IsFaceup() then c:ResetFlagEffect(summon_flag) c:RegisterFlagEffect(summon_flag,RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY,0,1,seat_of(0)+1) end end end)
  Duel.RegisterEffect(e,0) local sp=e:Clone() sp:SetCode(EVENT_SPSUMMON_SUCCESS) Duel.RegisterEffect(sp,0) local flip=e:Clone() flip:SetCode(EVENT_FLIP_SUMMON_SUCCESS) Duel.RegisterEffect(flip,0)
 end
 local function partner_summon(c) return c:GetFlagEffectLabel(summon_flag)==(2-seat_of(0)) and c:IsControler(0) and c:IsFaceup() end
 if not installed.cover then
  installed.cover=true local used=false
  local function saved(c,r) return partner_summon(c) and c:IsLocation(LOCATION_MZONE) and r&(REASON_BATTLE|REASON_EFFECT)~=0 and not c:IsReason(REASON_REPLACE) end
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EFFECT_DESTROY_REPLACE)
  e:SetTarget(function(e,tp,eg,ep,ev,re,r,rp,chk) local g=eg:Filter(saved,nil,r) if chk==0 then return not used and #g>0 end if used or #g==0 then return false end used=true e:SetLabelObject(g:GetFirst()) Relic.Flash() return true end)
  e:SetValue(function(e,c) return c==e:GetLabelObject() end) Duel.RegisterEffect(e,0)
 end
 if not installed.momentum then
  installed.momentum=true
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(EVENT_BATTLE_DESTROYING)
  e:SetOperation(function(e,tp,eg) for c in eg:Iter() do if partner_summon(c) and c:IsStatus(STATUS_OPPO_BATTLE) then Relic.Flash() Duel.Recover(0,300,REASON_EFFECT) end end end) Duel.RegisterEffect(e,0)
 end
end
install()
