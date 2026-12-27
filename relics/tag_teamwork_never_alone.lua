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
 if not s.enabled.payback then
  s.enabled.payback=true local used=-1
  register(EVENT_DESTROYED,function(e,tp,eg,ep,ev,re,r,rp)
   if used==Duel.GetTurnCount() then return end
   for c in eg:Iter() do
    if c:IsPreviousControler(0) and c:IsPreviousLocation(LOCATION_MZONE) and (partner(c) or s.departed[c:GetCardID()]==1-seat_of(0)) and c:GetReasonPlayer()==1 and c:IsReason(REASON_BATTLE|REASON_EFFECT) then
     used=Duel.GetTurnCount() Relic.Flash() Duel.Damage(1,500,REASON_EFFECT) break
    end
   end
  end)
 end
 if not s.enabled.chance then
  s.enabled.chance=true local used=false
  register(EVENT_PHASE_START|PHASE_STANDBY,function(e,tp)
   if used or Duel.GetTurnPlayer()~=0 or Duel.GetFieldGroupCount(0,LOCATION_MZONE,0)~=0 or Duel.GetLocationCount(0,LOCATION_MZONE)<1 then return end
   local g=Duel.GetMatchingGroup(function(c) return s.grave[c:GetCardID()]==1-seat_of(0) and c:IsMonster() and c:IsCanBeSpecialSummoned(e,0,0,false,false) end,0,LOCATION_GRAVE,0,nil)
   if #g==0 then return end
   Relic.Show() Duel.Hint(HINT_SELECTMSG,0,HINTMSG_SPSUMMON)
   local c=g:Select(0,1,1,nil):GetFirst()
   if c and Duel.SpecialSummon(c,0,0,0,false,false,POS_FACEUP)>0 then used=true Relic.Flash() end
  end)
 end
end
install()
