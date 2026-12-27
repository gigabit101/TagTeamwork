-- Tag Teamwork 1.3: remember actual summoners across the duel, including graveyard cards.
local function install()
 if not (Duel.GetPlayersCount and Card.GetCardID and Duel.GetTurnCount) then return end
 if Duel.GetPlayersCount(0)~=2 or Duel.GetPlayersCount(1)~=2 or Duel.GetTurnCount()~=0 then return end
 local function seat_of(p)
  local offset = p==0 and (__tag_first_vote_starter_v1 or 0) or 0
  local turns=Duel.GetTurnCount(p)
  if turns==0 then return offset end
  return (turns - (p==0 and 1 or 0) + offset) % 2
 end
 __tag_teamwork_v13=__tag_teamwork_v13 or {summoned={},grave={},departed={},enabled={}}
 local s=__tag_teamwork_v13
 local function register(code,op)
  local e=Effect.GlobalEffect() e:SetType(EFFECT_TYPE_FIELD|EFFECT_TYPE_CONTINUOUS) e:SetCode(code) e:SetOperation(op) Duel.RegisterEffect(e,0)
 end
 local function partner(c) return s.summoned[c:GetCardID()]==1-seat_of(0) end
 if not s.enabled.track then
  s.enabled.track=true
  local function record(e,tp,eg)
   for c in eg:Iter() do
    local id=c:GetCardID()
    s.grave[id]=nil s.departed[id]=nil
    if c:IsControler(0) and c:GetSummonPlayer()==0 and c:IsFaceup() then s.summoned[id]=seat_of(0)
    else s.summoned[id]=nil end
   end
  end
  register(EVENT_SUMMON_SUCCESS,record) register(EVENT_SPSUMMON_SUCCESS,record) register(EVENT_FLIP_SUMMON_SUCCESS,record)
  register(EVENT_TO_GRAVE,function(e,tp,eg)
   for c in eg:Iter() do
    local id=c:GetCardID()
    if c:IsPreviousControler(0) and c:IsPreviousLocation(LOCATION_MZONE) then s.grave[id]=s.summoned[id] else s.grave[id]=nil end
   end
  end)
  local function forget(e,tp,eg) for c in eg:Iter() do local id=c:GetCardID() s.grave[id]=nil if c:IsReason(REASON_DESTROY) then s.departed[id]=s.summoned[id] else s.departed[id]=nil end s.summoned[id]=nil end end
  register(EVENT_TO_HAND,forget) register(EVENT_TO_DECK,forget) register(EVENT_REMOVE,forget)
 end
 if not s.enabled.setup then
  s.enabled.setup=true local used=-1
  register(EVENT_CHAINING,function(e,tp,eg,ep,ev,re,r,rp)
   if Duel.GetTurnPlayer()~=0 or used==Duel.GetTurnCount() or rp~=0 or not re or not re:IsActiveType(TYPE_MONSTER) then return end
   local c=re:GetHandler()
   if c and c:IsControler(0) and c:IsLocation(LOCATION_MZONE) and c:IsFaceup() and partner(c) then
    used=Duel.GetTurnCount() Relic.Flash() Duel.Recover(0,400,REASON_EFFECT)
   end
  end)
 end
 if not s.enabled.double then
  s.enabled.double=true local flag=0x74616733
  local function buff(c)
   if c:GetFlagEffect(flag)>0 then return false end
   for _,code in ipairs({EFFECT_UPDATE_ATTACK,EFFECT_UPDATE_DEFENSE}) do
    local x=Effect.CreateEffect(c) x:SetType(EFFECT_TYPE_SINGLE) x:SetCode(code) x:SetValue(300) x:SetProperty(EFFECT_FLAG_CANNOT_DISABLE|EFFECT_FLAG_UNCOPYABLE) x:SetReset(RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY) c:RegisterEffect(x)
   end
   c:RegisterFlagEffect(flag,RESET_EVENT|RESETS_STANDARD|RESET_OVERLAY,0,1) return true
  end
  local function qualify(e,tp,eg)
   for c in eg:Iter() do
    if c:IsControler(0) and c:GetSummonPlayer()==0 and c:IsFaceup() then
     local g=Duel.GetMatchingGroup(function(mc) return mc:IsFaceup() and partner(mc) and mc:IsRace(c:GetRace()) end,0,LOCATION_MZONE,0,c)
     if #g>0 then local changed=buff(c) for mc in g:Iter() do if buff(mc) then changed=true end end if changed then Relic.Flash() end end
    end
   end
  end
  register(EVENT_SUMMON_SUCCESS,qualify) register(EVENT_SPSUMMON_SUCCESS,qualify) register(EVENT_FLIP_SUMMON_SUCCESS,qualify)
 end
end
install()
